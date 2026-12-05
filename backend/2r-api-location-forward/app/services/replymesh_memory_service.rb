# frozen_string_literal: true

require "digest"

class ReplymeshMemoryService
  CACHE_GROUP = :intelligence_memory
  CACHE_TTL = 5.minutes
  MAX_MEMORIES = 80

  SOURCE_CONFIG = {
    strategy: {
      source: "strategy",
      memory_type: "strategy",
      service: ReplymeshStrategyService,
      collection_key: :recommendations,
      summary_title_key: :biggest_priority
    },
    customer: {
      source: "customer",
      memory_type: "customer",
      service: CustomerIntelligenceService,
      collection_key: :opportunities,
      summary_title_key: :biggest_opportunity
    },
    product: {
      source: "product",
      memory_type: "product",
      service: ProductIntelligenceService,
      collection_key: :recommendations,
      summary_title_key: :champion_product
    },
    marketing: {
      source: "marketing",
      memory_type: "marketing",
      service: MarketingIntelligenceService,
      collection_key: :recommendations,
      summary_title_key: :recommended_campaign
    },
    decision: {
      source: "decision",
      memory_type: "decision",
      service: DecisionEngineService,
      collection_key: :secondary_decisions,
      summary_title_key: nil
    },
    recommendation: {
      source: "recommendation",
      memory_type: "recommendation",
      service: RecommendationEngineService,
      collection_key: :recommendations,
      summary_title_key: :top_recommendation
    }
  }.freeze

  class << self
    def list(company:, filters: {})
      new(company: company, filters: filters).list
    end

    def summary(company:)
      new(company: company).summary
    end

    def update_feedback!(company:, id:, attributes:)
      new(company: company).update_feedback!(id: id, attributes: attributes)
    end

    def record!(company:, source:, memory_type:, title:, description: nil, score: nil, priority: nil, confidence: nil, status: "waiting", impact_score: nil, metadata: {})
      new(company: company).record!(
        source: source,
        memory_type: memory_type,
        title: title,
        description: description,
        score: score,
        priority: priority,
        confidence: confidence,
        status: status,
        impact_score: impact_score,
        metadata: metadata
      )
    end
  end

  def initialize(company:, filters: {}, now: Time.current)
    @company = company
    @filters = filters.to_h.symbolize_keys
    @now = now
  end

  def list
    sync_from_intelligences

    ReplymeshCacheService.fetch(
      company: company,
      group: CACHE_GROUP,
      endpoint: :list,
      extra: cache_filters,
      expires_in: CACHE_TTL
    ) do
      {
        generated_at: now.iso8601,
        summary: build_summary,
        memories: filtered_scope.limit(MAX_MEMORIES).map { |memory| serialize(memory) },
        filters: cache_filters,
        source: "replymesh_memory_service"
      }
    end
  end

  def summary
    sync_from_intelligences

    ReplymeshCacheService.fetch(
      company: company,
      group: CACHE_GROUP,
      endpoint: :summary,
      expires_in: CACHE_TTL
    ) { build_summary }
  end

  def update_feedback!(id:, attributes:)
    memory = company.replymesh_memories.find(id)
    attrs = safe_feedback_attributes(attributes)
    memory.update!(attrs)
    ReplymeshCacheService.invalidate_company(company, groups: %i[dashboard intelligence_memory learning_engine])
    serialize(memory.reload)
  end

  def record!(source:, memory_type:, title:, description: nil, score: nil, priority: nil, confidence: nil, status: "waiting", impact_score: nil, metadata: {})
    safe_title = sanitize_text(title, limit: 180)
    return nil if safe_title.blank?

    safe_description = sanitize_text(description, limit: 480)
    safe_metadata = safe_metadata(metadata).merge("fingerprint" => fingerprint(source, memory_type, safe_title, safe_description))

    memory = company.replymesh_memories.find_or_initialize_by(
      source: source.to_s,
      memory_type: memory_type.to_s,
      title: safe_title
    )

    memory.assign_attributes(
      description: safe_description,
      score: bounded_score(score),
      priority: sanitize_priority(priority),
      confidence: bounded_score(confidence),
      status: ReplymeshMemory::STATUSES.include?(status.to_s) ? status.to_s : "waiting",
      impact_score: bounded_score(impact_score),
      metadata: memory.metadata.merge(safe_metadata).compact
    )
    memory.save!
    memory
  rescue ActiveRecord::RecordInvalid => e
    Rails.logger.warn("[ReplymeshMemoryService] record skipped company=#{company&.id}: #{e.class} #{e.message}")
    nil
  end

  private

  attr_reader :company, :filters, :now

  def sync_from_intelligences
    return if sync_recent?

    SOURCE_CONFIG.each_value { |config| sync_source(config) }
    Rails.cache.write(sync_key, true, expires_in: 5.minutes)
  rescue StandardError => e
    Rails.logger.warn("[ReplymeshMemoryService] sync skipped company=#{company&.id}: #{e.class} #{e.message}")
  end

  def sync_source(config)
    payload = safe_payload(config[:service])
    items = extract_items(payload, config)
    items.first(6).each { |item| record_item(config, item) }
  end

  def safe_payload(service)
    service.call(company: company)
  rescue StandardError => e
    Rails.logger.warn("[ReplymeshMemoryService] source unavailable company=#{company&.id} service=#{service}: #{e.class} #{e.message}")
    {}
  end

  def extract_items(payload, config)
    payload = normalize_hash(payload)
    items = Array(payload[config[:collection_key]])
    primary = payload[:primary_decision] if config[:source] == "decision"
    summary = normalize_hash(payload[:summary])
    summary_title = config[:summary_title_key] && summary[config[:summary_title_key]]

    rows = []
    rows << normalize_hash(primary) if primary.present?
    rows.concat(items.map { |item| normalize_hash(item) })
    rows << { title: summary_title, description: summary[:headline] || summary[:top_recommendation] } if summary_title.present?
    rows.reject { |item| item[:title].blank? && item[:description].blank? }.uniq { |item| [item[:title], item[:description]].join("|") }
  end

  def record_item(config, item)
    title = item[:title] || item[:headline] || item[:source_decision] || item[:objective]
    description = item[:description] || item[:reason] || item[:objective] || item[:expected_impact]
    score = item[:score] || item[:decision_score] || item[:confidence]

    record!(
      source: config[:source],
      memory_type: config[:memory_type],
      title: title,
      description: description,
      score: score,
      priority: item[:priority],
      confidence: item[:confidence],
      impact_score: item[:impact_score] || item[:score],
      metadata: {
        origin: config[:service].name,
        category: item[:category] || item[:source_category],
        matrix: item[:matrix] || item[:source_matrix],
        expected_return: item[:expected_return],
        source_id: item[:id]
      }
    )
  end

  def build_summary
    scope = company.replymesh_memories
    total = scope.count
    executed = scope.where(status: "executed").count
    ignored = scope.where(status: "ignored").count
    worked = scope.where(feedback: "Funcionou").count
    success_base = [executed + ignored + worked, 1].max

    {
      learning_count: total,
      executed_count: executed,
      ignored_count: ignored,
      waiting_count: scope.where(status: "waiting").count,
      failed_count: scope.where(status: "failed").count,
      archived_count: scope.where(status: "archived").count,
      success_rate: ((worked.to_f / success_base) * 100).round(1),
      average_confidence: scope.average(:confidence).to_f.round,
      average_impact: scope.average(:impact_score).to_f.round,
      latest_title: scope.recent.limit(1).pick(:title),
      source: "ReplyMesh Memory"
    }
  end

  def filtered_scope
    company.replymesh_memories
      .recent
      .by_status(valid_filter(:status, ReplymeshMemory::STATUSES))
      .by_source(valid_filter(:source, ReplymeshMemory::SOURCES))
      .by_memory_type(valid_filter(:memory_type, ReplymeshMemory::MEMORY_TYPES))
  end

  def safe_feedback_attributes(attributes)
    attrs = attributes.to_h.symbolize_keys
    feedback = attrs[:feedback].to_s
    status = attrs[:status].to_s

    {
      feedback: ReplymeshMemory::FEEDBACK_OPTIONS.include?(feedback) ? feedback : nil,
      status: ReplymeshMemory::STATUSES.include?(status) ? status : nil,
      result: sanitize_text(attrs[:result], limit: 360),
      success_score: bounded_score(attrs[:success_score]),
      impact_score: bounded_score(attrs[:impact_score]),
      executed_at: status == "executed" ? (attrs[:executed_at].presence || Time.current) : nil
    }.compact
  end

  def serialize(memory)
    {
      id: memory.id,
      source: memory.source,
      memory_type: memory.memory_type,
      title: memory.title,
      description: memory.description,
      score: memory.score,
      priority: memory.priority,
      confidence: memory.confidence,
      status: memory.status,
      feedback: memory.feedback,
      result: memory.result,
      success_score: memory.success_score,
      impact_score: memory.impact_score,
      executed_at: memory.executed_at&.iso8601,
      created_at: memory.created_at&.iso8601,
      updated_at: memory.updated_at&.iso8601,
      metadata: safe_metadata(memory.metadata)
    }
  end

  def cache_filters
    filters.slice(:status, :source, :memory_type).compact_blank
  end

  def valid_filter(key, allowed)
    value = filters[key].to_s
    allowed.include?(value) ? value : nil
  end

  def normalize_hash(value)
    value.is_a?(Hash) ? value.deep_symbolize_keys : {}
  end

  def sanitize_text(value, limit:)
    text = value.to_s.strip
    return "" if text.blank?

    text = text.gsub(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, "[email oculto]")
    text = text.gsub(/\b(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?\d{4,5}[-\s]?\d{4}\b/, "[telefone oculto]")
    text = text.gsub(/\b(?:pix|token|jwt|senha|password|api[_-]?key|secret)\b[:=]?\s*\S+/i, "[dado sensivel oculto]")
    text[0, limit]
  end

  def safe_metadata(value)
    return {} unless value.is_a?(Hash)

    value.each_with_object({}) do |(key, val), result|
      safe_key = key.to_s[0, 60]
      next if safe_key.match?(/token|secret|password|senha|jwt|pix|card|cartao/i)

      result[safe_key] = val.is_a?(String) ? sanitize_text(val, limit: 180) : val
    end
  end

  def sanitize_priority(value)
    text = value.to_s.strip
    return nil if text.blank?

    normalized = ActiveSupport::Inflector.transliterate(text).downcase
    return "Critica" if normalized == "critica"
    return "Alta" if normalized == "alta"
    return "Media" if normalized == "media"
    return "Baixa" if normalized == "baixa"

    text[0, 40]
  end

  def bounded_score(value)
    return nil if value.blank?

    [[value.to_f.round, 0].max, 100].min
  end

  def fingerprint(source, memory_type, title, description)
    Digest::SHA256.hexdigest([company.id, source, memory_type, title, description].join("|"))[0, 24]
  end

  def sync_recent?
    Rails.cache.read(sync_key).present?
  end

  def sync_key
    "company:#{company.id}:intelligence_memory:sync"
  end
end
