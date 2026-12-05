# frozen_string_literal: true

class ReplymeshCopilotService
  CACHE_GROUP = :copilot
  CACHE_ENDPOINT = :store_summary
  CACHE_TTL = 5.minutes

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
    sources = load_sources
    hub = sources[:hub]
    decision = sources[:decision]
    recommendations = sources[:recommendations]
    memory = sources[:memory]
    learning = sources[:learning]
    summary = hash_at(hub, :summary)
    executive = hash_at(hub, :executive_summary)
    primary = hash_at(decision, :primary_decision)
    plans = Array(value_at(recommendations, :recommendations)).first(5)

    payload = {
      generated_at: now.iso8601,
      greeting: greeting,
      store_name: company.name.to_s,
      store_score: bounded_score(value_at(hub, :overall_score)),
      store_status: simple_status(value_at(hub, :overall_score)),
      trend: trend_label(sources),
      summary: first_present(executive[:headline], "A ReplyMesh analisou sua loja e preparou as prioridades de hoje."),
      main_opportunity: first_present(summary[:biggest_opportunity], executive[:opportunity], "Aguardando dados suficientes"),
      main_risk: first_present(summary[:biggest_risk], executive[:risk], "Nenhum risco importante identificado"),
      today_plan: plans.map { |item| sanitize_plan(item) },
      insights: consolidated_insights(hub, learning),
      recommended_products: compact_texts(summary[:priority_product], value_at(sources[:product], :summary, :highest_potential_product)),
      recommended_customers: compact_texts(summary[:priority_customer], value_at(sources[:customer], :summary, :biggest_opportunity)),
      recommended_actions: plans.map { |item| text_at(item, :title, :objective) }.compact.uniq.first(5),
      suggested_campaign: first_present(summary[:suggested_campaign], value_at(sources[:marketing], :summary, :recommended_campaign), "Aguardando dados"),
      best_time: first_present(summary[:best_time], "Aguardando dados"),
      best_day: first_present(summary[:best_day], "Aguardando dados"),
      quick_answers: quick_answers(summary, primary, plans, hub, learning),
      learning_summary: {
        learning_score: bounded_score(value_at(learning, :learning_score)),
        success_rate: bounded_score(value_at(learning, :summary, :success_rate)),
        memories: value_at(memory, :learning_count).to_i
      },
      source: "replymesh_copilot_service"
    }

    instrument(payload)
    payload
  rescue StandardError => e
    Rails.logger.warn("[ReplymeshCopilotService] fallback company=#{company&.id}: #{e.class} #{e.message}")
    fallback_payload
  end

  def load_sources
    {
      brain: safe_source { ReplymeshBrainService.call(company: company, now: now) },
      strategy: safe_source { ReplymeshStrategyService.call(company: company, now: now) },
      decision: safe_source { DecisionEngineService.call(company: company, now: now) },
      recommendations: safe_source { RecommendationEngineService.call(company: company, now: now) },
      memory: safe_source { ReplymeshMemoryService.summary(company: company) },
      learning: safe_source { LearningEngineService.call(company: company, now: now) },
      customer: safe_source { CustomerIntelligenceService.call(company: company, now: now) },
      product: safe_source { ProductIntelligenceService.call(company: company, now: now) },
      marketing: safe_source { MarketingIntelligenceService.call(company: company, now: now) },
      hub: safe_source { ReplymeshIntelligenceHubService.call(company: company, now: now) }
    }
  end

  def quick_answers(summary, primary, plans, hub, learning)
    {
      sell_more_today: first_present(text_at(plans.first, :objective, :title), primary[:title], summary[:suggested_campaign], "Acompanhe os produtos com maior potencial hoje."),
      product_to_highlight: first_present(summary[:priority_product], "Aguardando dados de produtos"),
      what_is_falling: first_present(summary[:declining_category], summary[:biggest_risk], "Nenhuma queda importante identificada"),
      what_improved: first_present(summary[:growing_category], value_at(learning, :summary, :strongest_learning), "Aguardando mais historico"),
      customer_to_recover: first_present(summary[:priority_customer], "Aguardando dados de clientes"),
      overview: first_present(value_at(hub, :executive_summary, :headline), "A ReplyMesh continua acompanhando sua operacao.")
    }
  end

  def consolidated_insights(hub, learning)
    hub_rows = Array(value_at(hub, :insights)).map { |item| text_at(item, :description, :title) }
    learned_rows = Array(value_at(learning, :learned_insights)).map { |item| text_at(item, :insight, :title, :description, :pattern_key) }
    (hub_rows + learned_rows).compact.map { |text| sanitize_text(text) }.reject(&:blank?).uniq.first(8)
  end

  def sanitize_plan(item)
    hash = normalize_hash(item)
    {
      title: sanitize_text(hash[:title]),
      objective: sanitize_text(hash[:objective]),
      priority: sanitize_text(hash[:priority]),
      impact: sanitize_text(hash[:impact]),
      checklist: Array(hash[:checklist]).first(5).map { |entry| sanitize_text(entry) }
    }.compact
  end

  def greeting
    hour = now.in_time_zone(company.try(:timezone).presence || "America/Sao_Paulo").hour
    period = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite"
    "#{period}, #{company.name}"
  end

  def trend_label(sources)
    label = value_at(sources[:strategy], :summary, :trend) || value_at(sources[:brain], :summary, :trend)
    first_present(label, "Estavel")
  end

  def simple_status(score)
    value = bounded_score(score)
    return "Precisa de atencao" if value < 45
    return "Em evolucao" if value < 70

    "Boa"
  end

  def compact_texts(*values)
    values.flatten.compact.map { |value| sanitize_text(value) }.reject(&:blank?).uniq.first(5)
  end

  def text_at(item, *keys)
    hash = normalize_hash(item)
    sanitize_text(keys.filter_map { |key| hash[key] }.find(&:present?))
  end

  def hash_at(hash, *keys)
    normalize_hash(value_at(hash, *keys))
  end

  def value_at(hash, *keys)
    keys.reduce(hash) do |current, key|
      return nil unless current.is_a?(Hash)

      current[key] || current[key.to_s]
    end
  end

  def normalize_hash(value)
    value.is_a?(Hash) ? value.deep_symbolize_keys : {}
  end

  def safe_source
    normalize_hash(yield)
  rescue StandardError => e
    Rails.logger.warn("[ReplymeshCopilotService] source unavailable company=#{company&.id}: #{e.class} #{e.message}")
    {}
  end

  def sanitize_text(value)
    value.to_s.strip[0, 280]
  end

  def first_present(*values)
    values.find(&:present?)
  end

  def bounded_score(value)
    [[value.to_f.round, 0].max, 100].min
  end

  def instrument(payload)
    ActiveSupport::Notifications.instrument(
      "replymesh.copilot",
      company_id: company.id,
      store_score: payload[:store_score],
      payload_bytes: payload.to_json.bytesize
    )
  rescue StandardError
    nil
  end

  def fallback_payload
    {
      generated_at: now.iso8601,
      greeting: greeting,
      store_name: company.name.to_s,
      store_score: 0,
      store_status: "Em analise",
      trend: "Estavel",
      summary: "A ReplyMesh esta reunindo os dados da sua loja.",
      main_opportunity: "Aguardando dados suficientes",
      main_risk: "Nenhum risco importante identificado",
      today_plan: [],
      insights: [],
      recommended_products: [],
      recommended_customers: [],
      recommended_actions: [],
      quick_answers: {},
      source: "replymesh_copilot_service"
    }
  end
end
