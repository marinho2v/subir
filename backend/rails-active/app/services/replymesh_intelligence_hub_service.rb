# frozen_string_literal: true

class ReplymeshIntelligenceHubService
  CACHE_GROUP = :replymesh_intelligence
  CACHE_ENDPOINT = :executive_dashboard
  CACHE_TTL = 5.minutes

  PRIORITY_WEIGHT = {
    "critica" => 4,
    "crítica" => 4,
    "alta" => 3,
    "media" => 2,
    "média" => 2,
    "baixa" => 1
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
    summary = build_summary(sources)
    health_scores = build_health_scores(sources, summary)
    overall_score = weighted_score(health_scores)
    insights = consolidated_insights(sources)

    payload = {
      generated_at: now.iso8601,
      overall_score: overall_score,
      health_scores: health_scores,
      summary: summary.merge(
        overall_score: overall_score,
        health_label: health_label(overall_score),
        insights_count: insights.size
      ),
      executive_summary: executive_summary(summary, overall_score),
      insights: insights.first(20),
      sources: source_status(sources),
      source: "replymesh_intelligence_hub_service"
    }

    instrument(payload, started_at)
    payload
  rescue StandardError => e
    Rails.logger.warn("[ReplymeshIntelligenceHubService] fallback company=#{company&.id}: #{e.class} #{e.message}")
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

  def build_summary(sources)
    strategy_summary = normalize_hash(value_at(sources, :strategy, :summary))
    customer_summary = normalize_hash(value_at(sources, :customer_intelligence, :summary))
    product_summary = normalize_hash(value_at(sources, :product_intelligence, :summary))
    marketing_summary = normalize_hash(value_at(sources, :marketing_intelligence, :summary))

    {
      biggest_opportunity: first_present(
        strategy_summary[:biggest_opportunity],
        marketing_summary[:recommended_campaign],
        marketing_summary[:best_campaign],
        product_summary[:highest_potential_product],
        "Aguardando dados suficientes"
      ),
      biggest_risk: first_present(
        strategy_summary[:biggest_risk],
        product_summary[:forgotten_product],
        marketing_summary[:risk_level],
        "Nenhum risco critico detectado"
      ),
      priority_product: first_present(
        product_summary[:highest_potential_product],
        product_summary[:champion_product],
        product_summary[:growing_product],
        "Aguardando dados"
      ),
      priority_customer: first_present(
        customer_summary[:biggest_opportunity],
        customer_summary[:at_risk_customers].to_i.positive? ? "Clientes em risco" : nil,
        customer_summary[:vip_customers].to_i.positive? ? "Clientes VIP" : nil,
        "Aguardando dados"
      ),
      suggested_campaign: first_present(
        marketing_summary[:recommended_campaign],
        marketing_summary[:best_campaign],
        "Aguardando campanha sugerida"
      ),
      growing_category: first_present(
        marketing_summary[:best_category],
        strategy_summary[:growing_category],
        "Aguardando dados"
      ),
      declining_category: first_present(
        strategy_summary[:declining_category],
        product_summary[:declining_category],
        "Aguardando dados"
      ),
      best_time: first_present(marketing_summary[:best_time], strategy_summary[:best_time], "Aguardando dados"),
      best_day: first_present(marketing_summary[:best_day], strategy_summary[:best_day], "Aguardando dados"),
      estimated_potential_cents: [
        marketing_summary[:estimated_potential_cents],
        strategy_summary[:estimated_impact_cents]
      ].compact.map(&:to_i).max.to_i
    }
  end

  def build_health_scores(sources, summary)
    strategy_summary = normalize_hash(value_at(sources, :strategy, :summary))
    customer_summary = normalize_hash(value_at(sources, :customer_intelligence, :summary))
    product_summary = normalize_hash(value_at(sources, :product_intelligence, :summary))
    marketing_summary = normalize_hash(value_at(sources, :marketing_intelligence, :summary))

    {
      operation: bounded_score(strategy_summary[:operational_health] || strategy_summary[:strategic_score] || 70),
      marketing: bounded_score(marketing_summary[:marketing_score] || marketing_summary[:confidence] || 65),
      customers: bounded_score(customer_summary[:average_customer_score] || customer_summary[:customer_score] || 65),
      products: bounded_score(product_summary[:average_product_score] || product_summary[:product_score] || 65),
      strategy: bounded_score(strategy_summary[:strategic_score] || summary[:overall_score] || 70)
    }
  end

  def weighted_score(health_scores)
    values = %i[strategy customers products marketing].filter_map { |key| health_scores[key] }
    return 0 if values.empty?

    (values.sum.to_f / values.size).round
  end

  def consolidated_insights(sources)
    rows = []
    rows.concat(normalize_insight_list(value_at(sources, :strategy, :priorities), "Estratégia"))
    rows.concat(normalize_insight_list(value_at(sources, :strategy, :recommendations), "Estratégia"))
    rows.concat(normalize_insight_list(value_at(sources, :customer_intelligence, :insights), "Clientes"))
    rows.concat(normalize_insight_list(value_at(sources, :product_intelligence, :insights), "Produtos"))
    rows.concat(normalize_insight_list(value_at(sources, :marketing_intelligence, :recommendations), "Marketing"))
    rows.concat(normalize_insight_list(value_at(sources, :brain, :insights), "Brain"))

    dedupe_insights(rows)
      .sort_by { |item| [-priority_weight(item[:priority]), -item[:confidence].to_i, item[:title].to_s] }
  end

  def normalize_insight_list(list, origin)
    Array(list).filter_map do |item|
      hash = normalize_hash(item)
      title = sanitize_text(hash[:title] || hash[:label] || hash[:name])
      description = sanitize_text(hash[:description] || hash[:insight] || hash[:recommendation] || hash[:suggested_action])
      next if title.blank? && description.blank?

      {
        title: title.presence || origin,
        description: description.presence || "Acompanhe este ponto no painel.",
        priority: sanitize_priority(hash[:priority]),
        category: sanitize_text(hash[:category] || origin),
        confidence: bounded_score(hash[:confidence] || 60),
        estimated_value_cents: hash[:estimated_value_cents].to_i + hash[:impact_cents].to_i,
        origin: origin,
        suggested_action: sanitize_text(hash[:suggested_action] || hash[:action])
      }
    end
  end

  def dedupe_insights(rows)
    seen = {}
    rows.each_with_object([]) do |row, result|
      key = [row[:title], row[:description]].join(" ").downcase.gsub(/\s+/, " ").strip
      next if seen[key]

      seen[key] = true
      result << row
    end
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

  def executive_summary(summary, overall_score)
    {
      headline: "ReplyMesh Intelligence Score #{overall_score}/100",
      opportunity: summary[:biggest_opportunity],
      risk: summary[:biggest_risk],
      next_action: summary[:suggested_campaign],
      product_focus: summary[:priority_product],
      customer_focus: summary[:priority_customer]
    }
  end

  def fallback_payload(error)
    {
      generated_at: now.iso8601,
      overall_score: 0,
      health_scores: { operation: 0, marketing: 0, customers: 0, products: 0, strategy: 0 },
      summary: {
        overall_score: 0,
        health_label: "Indisponivel",
        biggest_opportunity: "Aguardando dados",
        biggest_risk: "Aguardando dados",
        priority_product: "Aguardando dados",
        priority_customer: "Aguardando dados",
        suggested_campaign: "Aguardando dados",
        growing_category: "Aguardando dados",
        declining_category: "Aguardando dados",
        best_time: "Aguardando dados",
        best_day: "Aguardando dados",
        insights_count: 0
      },
      executive_summary: {
        headline: "Intelligence Hub indisponivel",
        opportunity: "Aguardando dados",
        risk: "Aguardando dados"
      },
      insights: [],
      sources: {},
      error: error.class.name,
      source: "replymesh_intelligence_hub_service"
    }
  end

  def instrument(payload, started_at)
    duration_ms = ((monotonic_time - started_at) * 1000).round(1)
    ActiveSupport::Notifications.instrument(
      "replymesh.intelligence_hub",
      company_id: company.id,
      duration_ms: duration_ms,
      overall_score: payload[:overall_score],
      insights_count: payload[:insights].size,
      payload_bytes: payload.to_json.bytesize
    )
  rescue StandardError
    nil
  end

  def safe_hash
    normalize_hash(yield)
  rescue StandardError => e
    Rails.logger.warn("[ReplymeshIntelligenceHubService] source skipped company=#{company&.id}: #{e.class} #{e.message}")
    {}
  end

  def value_at(hash, *keys)
    keys.reduce(hash) do |current, key|
      return nil unless current.is_a?(Hash)

      current[key] || current[key.to_s]
    end
  end

  def normalize_hash(value)
    return {} unless value.is_a?(Hash)

    value.deep_symbolize_keys
  end

  def sanitize_text(value)
    value.to_s.strip[0, 240]
  end

  def sanitize_priority(value)
    text = value.to_s.strip
    text.present? ? text : "Media"
  end

  def priority_weight(priority)
    PRIORITY_WEIGHT[priority.to_s.downcase] || 1
  end

  def first_present(*values)
    values.find { |value| value.present? }
  end

  def bounded_score(value)
    [[value.to_f.round, 0].max, 100].min
  end

  def health_label(score)
    return "Critico" if score < 45
    return "Atencao" if score < 70

    "Saudavel"
  end

  def monotonic_time
    Process.clock_gettime(Process::CLOCK_MONOTONIC)
  end
end
