# frozen_string_literal: true

require "digest"

class RecommendationEngineService
  CACHE_GROUP = :recommendation_engine
  CACHE_ENDPOINT = :summary
  CACHE_TTL = 5.minutes

  PRIORITY_WEIGHT = {
    "critica" => 4,
    "alta" => 3,
    "media" => 2,
    "baixa" => 1
  }.freeze

  IMPACT_WEIGHT = {
    "Muito Alto" => 4,
    "Alto" => 3,
    "Medio" => 2,
    "Baixo" => 1
  }.freeze

  class << self
    def call(company:, now: Time.current)
      new(company: company, now: now).call
    end
  end

  def initialize(company:, now: Time.current)
    @company = company
    @now = now
  end

  def call
    ReplymeshCacheService.fetch(
      company: company,
      group: CACHE_GROUP,
      endpoint: CACHE_ENDPOINT,
      expires_in: CACHE_TTL
    ) { build_payload }
  end

  private

  attr_reader :company, :now

  def build_payload
    started_at = monotonic_time
    decision_payload = safe_decision_payload
    recommendations = build_recommendations(decision_payload)
    summary = build_summary(recommendations, decision_payload)

    payload = {
      generated_at: now.iso8601,
      summary: summary,
      recommendation_count: recommendations.size,
      recommendations: recommendations,
      source_decision_engine: {
        decision_score: decision_payload[:decision_score],
        confidence: decision_payload[:confidence],
        primary_decision: decision_payload.dig(:primary_decision, :title),
        generated_at: decision_payload[:generated_at]
      },
      source: "recommendation_engine_service"
    }

    instrument(payload, started_at)
    payload
  rescue StandardError => e
    Rails.logger.warn("[RecommendationEngineService] fallback company=#{company&.id}: #{e.class} #{e.message}")
    fallback_payload(e)
  end

  def safe_decision_payload
    normalize_hash(DecisionEngineService.call(company: company, now: now))
  rescue StandardError => e
    Rails.logger.warn("[RecommendationEngineService] decision engine unavailable company=#{company&.id}: #{e.class} #{e.message}")
    {}
  end

  def build_recommendations(decision_payload)
    decisions = [
      normalize_hash(decision_payload[:primary_decision]),
      *Array(decision_payload[:secondary_decisions]).map { |item| normalize_hash(item) }
    ].reject { |item| item[:title].blank? }

    dedupe(decisions.map { |decision| recommendation_for(decision) })
      .sort_by { |item| [-priority_weight(item[:priority]), -IMPACT_WEIGHT.fetch(item[:impact], 1), -item[:confidence].to_i, item[:title].to_s] }
      .first(10)
  end

  def recommendation_for(decision)
    category = sanitize_text(decision[:category]).presence || "Estrategia"
    priority = sanitize_priority(decision[:priority])
    confidence = bounded_score(decision[:confidence] || 50)
    title = plan_title(decision)
    impact = impact_level(decision, priority, confidence)
    effort = effort_level(category, priority)
    expected_return = expected_return_for(category, decision)

    {
      id: stable_id([title, decision[:title], category].join("|")),
      title: title,
      objective: objective_for(decision, category),
      reason: sanitize_text(decision[:reason]).presence || "O Motor de Decisao apontou esta prioridade para a loja.",
      expected_impact: "Impacto #{impact.downcase} com base no Motor de Decisao.",
      impact: impact,
      effort: effort,
      priority: priority,
      confidence: confidence,
      estimated_time: estimated_time(effort),
      expected_return: expected_return,
      source_decision: sanitize_text(decision[:title]),
      source_category: category,
      source_matrix: sanitize_text(decision[:matrix]),
      checklist: checklist_for(category, decision),
      timeline: timeline_for(category, effort),
      notes: "Plano informativo. Nenhuma automacao sera executada automaticamente."
    }
  end

  def build_summary(recommendations, decision_payload)
    top = recommendations.first || {}
    {
      recommendation_count: recommendations.size,
      highest_priority: top[:priority] || "Baixa",
      expected_impact: top[:impact] || "Baixo",
      top_recommendation: top[:title] || "Acompanhar operacao da loja",
      expected_return: top[:expected_return] || "Melhor previsibilidade",
      decision_score: decision_payload[:decision_score].to_i,
      source: "Decision Engine"
    }
  end

  def plan_title(decision)
    source_title = sanitize_text(decision[:title])
    action = sanitize_text(decision[:suggested_action])
    text = [source_title, action].join(" ").downcase

    return "Plano para recuperar clientes com maior chance de compra" if text.match?(/recuper|abandono|cliente/)
    return "Plano para aumentar o ticket medio" if text.match?(/ticket|combo|bebida|adicional/)
    return "Plano para destacar produtos prioritarios" if text.match?(/produto|categoria|campeao|destaque/)
    return "Plano para melhorar campanhas e promocoes" if text.match?(/marketing|campanha|banner|cupom|promoc/)
    return "Plano para proteger margem e conversao" if text.match?(/margem|desconto|preco/)

    "Plano de acao: #{source_title.presence || 'Acompanhar operacao'}"
  end

  def objective_for(decision, category)
    title = sanitize_text(decision[:title])
    {
      "Clientes" => "Melhorar relacionamento, recorrencia e conversao dos clientes prioritarios.",
      "Marketing" => "Transformar a prioridade comercial em uma acao de marketing clara e mensuravel.",
      "Produtos" => "Aumentar visibilidade e conversao dos produtos indicados pela inteligencia.",
      "Recovery" => "Reduzir abandono e recuperar pedidos com abordagem segura.",
      "Estrategia" => "Organizar a proxima acao operacional da loja com foco em resultado."
    }.fetch(category, "Executar um plano simples para apoiar a decisao: #{title}.")
  end

  def checklist_for(category, decision)
    base = case category
           when "Clientes"
             ["Revisar clientes recorrentes no painel", "Separar uma oferta sem spam", "Acompanhar retorno antes de repetir a acao"]
           when "Marketing"
             ["Definir objetivo da campanha", "Escolher produto ou categoria principal", "Conferir se banner/cupom faz sentido"]
           when "Produtos"
             ["Revisar foto e descricao do produto", "Conferir preco e disponibilidade", "Destacar produto se fizer sentido"]
           when "Recovery"
             ["Conferir carrinhos recentes", "Validar cooldown de mensagens", "Acompanhar conversao da recuperacao"]
           else
             ["Revisar dados do painel", "Escolher uma acao pequena", "Medir resultado antes de ampliar"]
           end

    suggested = sanitize_text(decision[:suggested_action])
    base << suggested if suggested.present? && base.none? { |item| item.downcase == suggested.downcase }
    base.first(6)
  end

  def timeline_for(category, effort)
    [
      { step: "1", title: "Revisar", description: "Conferir os dados que sustentam a recomendacao.", estimate: effort == "Muito Baixo" ? "5 min" : "10 min" },
      { step: "2", title: "Preparar", description: "Montar a acao manualmente no painel correto.", estimate: estimated_time(effort) },
      { step: "3", title: "Acompanhar", description: "Comparar resultado antes e depois da acao.", estimate: category == "Recovery" ? "24h" : "1 a 3 dias" }
    ]
  end

  def impact_level(decision, priority, confidence)
    text = [decision[:expected_impact], decision[:matrix], priority].join(" ")
    return "Muito Alto" if priority == "Critica" || confidence >= 88
    return "Alto" if text.match?(/alto|critico|importante/i) || confidence >= 72
    return "Medio" if priority == "Media" || confidence >= 50

    "Baixo"
  end

  def effort_level(category, priority)
    return "Muito Baixo" if category == "Monitoramento"
    return "Baixo" if %w[Produtos Marketing].include?(category) && priority != "Critica"
    return "Medio" if %w[Clientes Recovery Estrategia].include?(category)
    return "Alto" if priority == "Critica"

    "Medio"
  end

  def expected_return_for(category, decision)
    text = [category, decision[:title], decision[:suggested_action]].join(" ").downcase
    return "Reducao de abandono" if text.match?(/abandono|recuper/)
    return "Maior ticket" if text.match?(/ticket|combo|adicional/)
    return "Maior recorrencia" if text.match?(/cliente|vip|recorr/)
    return "Melhor margem" if text.match?(/margem|proteger/)
    return "Maior conversao" if text.match?(/produto|categoria|destaque/)
    return "Maior fidelizacao" if text.match?(/cupom|promoc|marketing/)

    "Maior faturamento"
  end

  def estimated_time(effort)
    {
      "Muito Baixo" => "5 a 10 minutos",
      "Baixo" => "10 a 20 minutos",
      "Medio" => "20 a 40 minutos",
      "Alto" => "40 a 60 minutos",
      "Muito Alto" => "1 a 2 horas"
    }.fetch(effort, "20 a 40 minutos")
  end

  def dedupe(recommendations)
    seen = {}
    recommendations.each_with_object([]) do |item, result|
      key = ActiveSupport::Inflector.transliterate(item[:title].to_s).downcase.gsub(/\s+/, " ").strip
      next if seen[key]

      seen[key] = true
      result << item
    end
  end

  def fallback_payload(error)
    {
      generated_at: now.iso8601,
      summary: {
        recommendation_count: 0,
        highest_priority: "Baixa",
        expected_impact: "Baixo",
        top_recommendation: "Plano de Acao indisponivel",
        expected_return: "Aguardando dados",
        decision_score: 0,
        source: "Fallback seguro"
      },
      recommendation_count: 0,
      recommendations: [],
      source_decision_engine: {},
      source: "recommendation_engine_service",
      error: error.class.name
    }
  end

  def instrument(payload, started_at)
    duration_ms = ((monotonic_time - started_at) * 1000).round(1)
    ActiveSupport::Notifications.instrument(
      "replymesh.recommendation_engine",
      company_id: company.id,
      duration_ms: duration_ms,
      recommendation_count: payload[:recommendation_count],
      payload_bytes: payload.to_json.bytesize
    )
  rescue StandardError
    nil
  end

  def sanitize_priority(value)
    text = ActiveSupport::Inflector.transliterate(value.to_s).downcase.strip
    return "Critica" if text == "critica"
    return "Alta" if text == "alta"
    return "Media" if text == "media"
    return "Baixa" if text == "baixa"

    "Media"
  end

  def priority_weight(priority)
    PRIORITY_WEIGHT.fetch(ActiveSupport::Inflector.transliterate(priority.to_s).downcase, 1)
  end

  def normalize_hash(value)
    return {} unless value.is_a?(Hash)

    value.deep_symbolize_keys
  end

  def sanitize_text(value)
    value.to_s.strip[0, 260]
  end

  def bounded_score(value)
    [[value.to_f.round, 0].max, 100].min
  end

  def stable_id(value)
    Digest::SHA256.hexdigest(value.to_s)[0, 16]
  end

  def monotonic_time
    Process.clock_gettime(Process::CLOCK_MONOTONIC)
  end
end
