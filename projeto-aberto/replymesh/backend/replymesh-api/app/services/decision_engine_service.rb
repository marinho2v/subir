# frozen_string_literal: true

require "digest"

class DecisionEngineService
  CACHE_GROUP = :decision_engine
  CACHE_ENDPOINT = :summary
  CACHE_TTL = 5.minutes

  PRIORITY_WEIGHT = {
    "critica" => 4,
    "crítica" => 4,
    "alta" => 3,
    "media" => 2,
    "média" => 2,
    "baixa" => 1
  }.freeze

  MATRIX_WEIGHT = {
    "Critico" => 4,
    "Importante" => 3,
    "Oportunidade" => 2,
    "Monitoramento" => 1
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
    sources = load_sources
    decisions = consolidate_decisions(sources)
    primary = choose_primary_decision(decisions)
    secondary = decisions.reject { |item| item[:id] == primary[:id] }.first(8)
    matrix = decision_matrix([primary, *secondary])
    score = decision_score(primary, secondary)

    payload = {
      generated_at: now.iso8601,
      decision_score: score,
      confidence: primary[:confidence].to_i,
      primary_decision: primary,
      secondary_decisions: secondary,
      decision_matrix: matrix,
      explanation: explanation(primary, sources),
      sources: source_status(sources),
      source: "decision_engine_service"
    }

    instrument(payload, started_at)
    payload
  rescue StandardError => e
    Rails.logger.warn("[DecisionEngineService] fallback company=#{company&.id}: #{e.class} #{e.message}")
    fallback_payload(e)
  end

  def load_sources
    {
      brain: safe_hash { ReplymeshBrainService.call(company: company, now: now) },
      strategy: safe_hash { ReplymeshStrategyService.call(company: company, now: now) },
      customer_intelligence: safe_hash { CustomerIntelligenceService.call(company: company, now: now) },
      product_intelligence: safe_hash { ProductIntelligenceService.call(company: company, now: now) },
      marketing_intelligence: safe_hash { MarketingIntelligenceService.call(company: company, now: now) }
    }
  end

  def consolidate_decisions(sources)
    rows = []
    rows.concat(normalize_source_decisions(value_at(sources, :strategy, :priorities), "Estrategia"))
    rows.concat(normalize_source_decisions(value_at(sources, :strategy, :recommendations), "Estrategia"))
    rows.concat(normalize_source_decisions(value_at(sources, :customer_intelligence, :insights), "Clientes"))
    rows.concat(normalize_source_decisions(value_at(sources, :product_intelligence, :insights), "Produtos"))
    rows.concat(normalize_source_decisions(value_at(sources, :marketing_intelligence, :recommendations), "Marketing"))
    rows.concat(normalize_source_decisions(value_at(sources, :brain, :insights), "Brain"))
    rows.concat(normalize_brain_strategies(value_at(sources, :brain, :top_strategies)))

    dedupe(rows).map { |row| resolve_conflicts(row, rows) }
      .sort_by { |item| [-MATRIX_WEIGHT.fetch(item[:matrix], 1), -priority_weight(item[:priority]), -item[:expected_impact_cents].to_i, -item[:confidence].to_i, item[:title].to_s] }
  end

  def normalize_source_decisions(list, origin)
    Array(list).filter_map do |item|
      hash = normalize_hash(item)
      title = sanitize_text(hash[:title] || hash[:label] || hash[:name])
      reason = sanitize_text(hash[:reason] || hash[:description] || hash[:insight] || hash[:recommendation])
      next if title.blank? && reason.blank?

      build_decision(
        title: decision_title(title.presence || reason),
        reason: reason.presence || "Dados operacionais indicaram esta prioridade.",
        suggested_action: sanitize_text(hash[:suggested_action] || hash[:action] || hash[:next_action]),
        priority: hash[:priority],
        category: hash[:category] || origin,
        confidence: hash[:confidence],
        expected_impact_cents: hash[:estimated_value_cents].to_i + hash[:impact_cents].to_i + hash[:impact].to_i,
        origin: origin,
        source_ref: hash[:origin] || hash[:source]
      )
    end
  end

  def normalize_brain_strategies(list)
    Array(list).filter_map do |item|
      hash = normalize_hash(item)
      label = sanitize_text(hash[:label] || hash[:dimension_value])
      next if label.blank?

      build_decision(
        title: "Reforcar estrategia #{label}",
        reason: "O historico recente aponta bom desempenho desta estrategia.",
        suggested_action: "Priorizar esta linha nas proximas acoes comerciais.",
        priority: "Media",
        category: "Estrategia",
        confidence: rate_to_confidence(hash[:conversion_rate]),
        expected_impact_cents: hash[:estimated_value_cents],
        origin: "Brain",
        source_ref: "Learning estatistico"
      )
    end
  end

  def build_decision(title:, reason:, suggested_action:, priority:, category:, confidence:, expected_impact_cents:, origin:, source_ref:)
    normalized_priority = sanitize_priority(priority)
    normalized_category = sanitize_text(category).presence || "Estrategia"
    {
      id: stable_id([title, reason, origin, normalized_category].join("|")),
      title: title,
      reason: reason,
      expected_impact: expected_impact_label(expected_impact_cents),
      expected_impact_cents: expected_impact_cents.to_i,
      confidence: bounded_score(confidence || default_confidence(normalized_priority)),
      priority: normalized_priority,
      category: normalized_category,
      matrix: matrix_kind(normalized_priority, confidence),
      source: origin,
      source_ref: sanitize_text(source_ref),
      suggested_action: suggested_action.presence || default_action(normalized_category),
      why_chosen: "",
      supporting_data: []
    }
  end

  def choose_primary_decision(decisions)
    decisions.first || build_decision(
      title: "Acompanhar operacao da loja",
      reason: "Ainda nao ha dados suficientes para uma decisao comercial mais especifica.",
      suggested_action: "Continue registrando pedidos para o motor gerar decisoes melhores.",
      priority: "Baixa",
      category: "Monitoramento",
      confidence: 35,
      expected_impact_cents: 0,
      origin: "Decision Engine",
      source_ref: "Fallback seguro"
    )
  end

  def decision_matrix(decisions)
    {
      critico: decisions.select { |item| item[:matrix] == "Critico" }.first(5),
      importante: decisions.select { |item| item[:matrix] == "Importante" }.first(5),
      oportunidade: decisions.select { |item| item[:matrix] == "Oportunidade" }.first(5),
      monitoramento: decisions.select { |item| item[:matrix] == "Monitoramento" }.first(5)
    }
  end

  def decision_score(primary, secondary)
    base = primary[:confidence].to_i
    support = secondary.first(3).sum { |item| item[:confidence].to_i } / 10
    impact_bonus = primary[:expected_impact_cents].to_i.positive? ? 8 : 0
    bounded_score(base + support + impact_bonus)
  end

  def explanation(primary, sources)
    participating = source_status(sources).select { |_key, data| data[:available] }.keys.map(&:to_s)
    {
      why: "Esta decisao foi escolhida por combinar prioridade, impacto esperado, confianca e conflito entre recomendacoes.",
      chosen_reason: primary[:reason],
      participating_intelligences: participating,
      supporting_data: [
        "Prioridade: #{primary[:priority]}",
        "Categoria: #{primary[:category]}",
        "Origem principal: #{primary[:source]}",
        "Confianca: #{primary[:confidence]}%"
      ],
      conflict_resolution: primary[:conflict_resolution]
    }
  end

  def resolve_conflicts(row, all_rows)
    text = [row[:title], row[:reason], row[:suggested_action]].join(" ").downcase
    margin_conflict = text.match?(/desconto|cupom|promo/) &&
      all_rows.any? { |item| [item[:title], item[:reason]].join(" ").downcase.match?(/margem|campe[aã]o|proteger/) }

    return row unless margin_conflict

    row.merge(
      title: "Proteger margem antes de oferecer desconto",
      reason: "Marketing sugeriu incentivo, mas a inteligencia de produto indica cuidado com margem ou produto campeao.",
      suggested_action: "Priorizar destaque, combo ou frete controlado antes de criar desconto direto.",
      category: "Estrategia",
      matrix: "Importante",
      conflict_resolution: "Desconto direto foi reduzido porque existe sinal de protecao de margem/produto campeao."
    )
  end

  def source_status(sources)
    sources.transform_values do |payload|
      {
        available: payload.present?,
        source: payload[:source],
        generated_at: payload[:generated_at]
      }
    end
  end

  def fallback_payload(error)
    {
      generated_at: now.iso8601,
      decision_score: 0,
      confidence: 0,
      primary_decision: {
        title: "Motor de Decisao indisponivel",
        reason: "Nao foi possivel consolidar as inteligencias agora.",
        expected_impact: "Indisponivel",
        confidence: 0,
        priority: "Baixa",
        category: "Monitoramento",
        matrix: "Monitoramento",
        source: "decision_engine_service",
        suggested_action: "Tente novamente em alguns instantes."
      },
      secondary_decisions: [],
      decision_matrix: { critico: [], importante: [], oportunidade: [], monitoramento: [] },
      explanation: { why: "Fallback seguro.", error: error.class.name },
      sources: {},
      source: "decision_engine_service"
    }
  end

  def instrument(payload, started_at)
    duration_ms = ((monotonic_time - started_at) * 1000).round(1)
    ActiveSupport::Notifications.instrument(
      "replymesh.decision_engine",
      company_id: company.id,
      duration_ms: duration_ms,
      decision_score: payload[:decision_score],
      payload_bytes: payload.to_json.bytesize
    )
  rescue StandardError
    nil
  end

  def dedupe(rows)
    seen = {}
    rows.each_with_object([]) do |row, result|
      key = [row[:title], row[:category]].join("|").downcase.gsub(/\s+/, " ").strip
      next if seen[key]

      seen[key] = true
      result << row
    end
  end

  def decision_title(value)
    text = sanitize_text(value)
    return "Recuperar clientes VIP" if text.match?(/vip|recorrente|cliente/i)
    return "Reduzir abandono" if text.match?(/abandono|recuper/i)
    return "Melhorar vendas de produtos" if text.match?(/produto|categoria|combo/i)
    return "Aumentar ticket medio" if text.match?(/ticket|faturamento|venda/i)

    text
  end

  def matrix_kind(priority, confidence)
    weight = priority_weight(priority)
    score = bounded_score(confidence || 50)
    return "Critico" if weight >= 4 || (weight >= 3 && score >= 85)
    return "Importante" if weight >= 3 || score >= 75
    return "Oportunidade" if weight >= 2 || score >= 55

    "Monitoramento"
  end

  def sanitize_priority(value)
    text = value.to_s.strip
    normalized = ActiveSupport::Inflector.transliterate(text).downcase
    return "Critica" if normalized == "critica"
    return "Alta" if normalized == "alta"
    return "Media" if normalized == "media"
    return "Baixa" if normalized == "baixa"

    "Media"
  end

  def priority_weight(priority)
    PRIORITY_WEIGHT[ActiveSupport::Inflector.transliterate(priority.to_s).downcase] || 1
  end

  def default_confidence(priority)
    { "Critica" => 82, "Alta" => 74, "Media" => 62, "Baixa" => 45 }.fetch(priority, 55)
  end

  def default_action(category)
    {
      "Marketing" => "Planejar uma acao comercial controlada.",
      "Produtos" => "Revisar destaque, descricao e oferta do produto.",
      "Clientes" => "Priorizar clientes com maior chance de retorno.",
      "Recovery" => "Acompanhar recuperacao antes de aumentar incentivo."
    }.fetch(category, "Acompanhar e revisar no painel.")
  end

  def expected_impact_label(cents)
    value = cents.to_i
    return "Baixo" if value <= 0

    "R$ #{format('%.2f', value / 100.0).tr('.', ',')}"
  end

  def rate_to_confidence(value)
    rate = value.to_f
    rate *= 100 if rate <= 1
    bounded_score(rate)
  end

  def value_at(hash, *keys)
    keys.reduce(hash) do |current, key|
      return nil unless current.is_a?(Hash)

      current[key] || current[key.to_s]
    end
  end

  def safe_hash
    normalize_hash(yield)
  rescue StandardError => e
    Rails.logger.warn("[DecisionEngineService] source skipped company=#{company&.id}: #{e.class} #{e.message}")
    {}
  end

  def normalize_hash(value)
    return {} unless value.is_a?(Hash)

    value.deep_symbolize_keys
  end

  def sanitize_text(value)
    value.to_s.strip[0, 240]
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
