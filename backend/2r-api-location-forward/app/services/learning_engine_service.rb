# frozen_string_literal: true

require "digest"

class LearningEngineService
  CACHE_GROUP = :learning_engine
  CACHE_ENDPOINT = :summary
  CACHE_TTL = 5.minutes
  MAX_PATTERNS = 24
  MIN_SAMPLE_FOR_CONFIDENCE = 3.0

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
    memory_summary = safe_memory_summary
    synchronize_learning_patterns
    patterns = company.replymesh_learnings.strongest.limit(MAX_PATTERNS).to_a
    stats = aggregate_stats(patterns, memory_summary)
    score = learning_score(stats)

    payload = {
      generated_at: now.iso8601,
      learning_score: score,
      summary: summary_payload(score, stats, patterns),
      learned_insights: learned_insights(patterns, stats),
      patterns: patterns.map { |pattern| serialize_pattern(pattern) },
      recommendations_that_work: serialize_collection(patterns.select { |pattern| pattern.success_count.to_i.positive? && pattern.success_rate >= 50 }.first(8)),
      ignored_recommendations: serialize_collection(patterns.select { |pattern| pattern.ignore_count.to_i.positive? }.sort_by { |pattern| [-pattern.ignore_rate, pattern.pattern_key] }.first(8)),
      historical_comparison: historical_comparison,
      global_learning: global_learning,
      source: "learning_engine_service"
    }

    instrument(payload, started_at)
    payload
  rescue StandardError => e
    Rails.logger.warn("[LearningEngineService] fallback company=#{company&.id}: #{e.class} #{e.message}")
    fallback_payload(e)
  end

  def safe_memory_summary
    ReplymeshMemoryService.summary(company: company)
  rescue StandardError => e
    Rails.logger.warn("[LearningEngineService] memory summary unavailable company=#{company&.id}: #{e.class} #{e.message}")
    {}
  end

  def synchronize_learning_patterns
    grouped = Hash.new { |hash, key| hash[key] = { success: 0, failure: 0, ignored: 0 } }

    memory_scope.find_each(batch_size: 100) do |memory|
      outcome = outcome_for(memory)
      next if outcome.blank?

      pattern_keys(memory).each do |source, type, key|
        bucket = grouped[[source, type, key]]
        bucket[outcome] += 1
      end
    end

    grouped.each do |(source, pattern_type, pattern_key), counts|
      total = counts.values.sum
      confidence = confidence_score(counts, total)
      learning = company.replymesh_learnings.find_or_initialize_by(
        source: source,
        pattern_type: pattern_type,
        pattern_key: pattern_key
      )
      learning.assign_attributes(
        success_count: counts[:success],
        failure_count: counts[:failure],
        ignore_count: counts[:ignored],
        confidence_score: confidence
      )
      learning.save! if learning.changed?
    end
  end

  def memory_scope
    company.replymesh_memories.select(
      :id,
      :source,
      :memory_type,
      :title,
      :priority,
      :status,
      :feedback,
      :success_score,
      :impact_score,
      :confidence,
      :created_at,
      :metadata
    )
  end

  def outcome_for(memory)
    return :success if memory.status == "executed" || memory.feedback == "Funcionou" || memory.success_score.to_i >= 70
    return :failure if memory.status == "failed" || memory.feedback == "Nao funcionou"
    return :ignored if memory.status == "ignored" || memory.feedback == "Ignorado"

    nil
  end

  def pattern_keys(memory)
    rows = []
    source = safe_key(memory.source, fallback: "unknown")
    rows << [source, "source", source]
    rows << [source, "memory_type", safe_key(memory.memory_type, fallback: "unknown")]
    rows << [source, "priority", safe_key(memory.priority, fallback: "sem_prioridade")] if memory.priority.present?
    rows << [source, "status", safe_key(memory.status, fallback: "waiting")]
    rows << [source, "feedback", safe_key(memory.feedback, fallback: "sem_feedback")] if memory.feedback.present?

    title_key = normalize_pattern_title(memory.title)
    rows << [source, "recommendation", title_key] if title_key.present? && memory.memory_type == "recommendation"

    category = normalize_metadata(memory.metadata)[:category]
    rows << [source, "category", safe_key(category, fallback: "sem_categoria")] if category.present?
    rows
  end

  def confidence_score(counts, total)
    return 0 if total.zero?

    success_rate = counts[:success].to_f / total
    sample_factor = [total / MIN_SAMPLE_FOR_CONFIDENCE, 1.0].min
    ((success_rate * 100) * sample_factor).round.clamp(0, 100)
  end

  def aggregate_stats(patterns, memory_summary)
    total_memories = memory_summary[:learning_count].to_i
    total_patterns = patterns.size
    total_success = patterns.sum(&:success_count).to_i
    total_failure = patterns.sum(&:failure_count).to_i
    total_ignored = patterns.sum(&:ignore_count).to_i
    total_outcomes = total_success + total_failure + total_ignored
    feedback_count = company.replymesh_memories.where.not(feedback: [nil, ""]).count
    executed_count = company.replymesh_memories.where(status: "executed").count

    {
      total_memories: total_memories,
      total_patterns: total_patterns,
      total_success: total_success,
      total_failure: total_failure,
      total_ignored: total_ignored,
      total_outcomes: total_outcomes,
      feedback_rate: percentage(feedback_count, [total_memories, 1].max),
      success_rate: percentage(total_success, [total_outcomes, 1].max),
      ignored_rate: percentage(total_ignored, [total_outcomes, 1].max),
      executed_rate: percentage(executed_count, [total_memories, 1].max),
      consistency: patterns.first&.confidence_score.to_i,
      strongest_pattern: patterns.first
    }
  end

  def learning_score(stats)
    volume_score = [[stats[:total_memories].to_f / 30 * 100, 100].min, 0].max
    score = (volume_score * 0.2) +
            (stats[:success_rate] * 0.3) +
            (stats[:feedback_rate] * 0.2) +
            (stats[:consistency] * 0.2) +
            (stats[:executed_rate] * 0.1)
    score.round.clamp(0, 100)
  end

  def summary_payload(score, stats, patterns)
    strongest = stats[:strongest_pattern]
    {
      learning_score: score,
      total_memories: stats[:total_memories],
      total_patterns: stats[:total_patterns],
      success_rate: stats[:success_rate],
      ignored_rate: stats[:ignored_rate],
      feedback_rate: stats[:feedback_rate],
      strongest_pattern: strongest ? label_for(strongest) : "Aguardando mais memoria",
      strongest_learning: insight_for_pattern(strongest),
      top_successful_recommendation: label_for(patterns.find { |pattern| pattern.pattern_type == "recommendation" && pattern.success_count.to_i.positive? }),
      top_ignored_recommendation: label_for(patterns.find { |pattern| pattern.ignore_count.to_i.positive? }),
      source: "ReplyMesh Learning Engine"
    }
  end

  def learned_insights(patterns, stats)
    insights = []
    strongest = stats[:strongest_pattern]
    insights << insight_for_pattern(strongest) if strongest

    best_recommendation = patterns.find { |pattern| pattern.pattern_type == "recommendation" && pattern.success_rate >= 50 }
    insights << "#{label_for(best_recommendation)} costuma funcionar melhor nesta loja." if best_recommendation

    ignored = patterns.find { |pattern| pattern.ignore_rate >= 50 && pattern.total_count >= 2 }
    insights << "#{label_for(ignored)} tem sido ignorado com frequencia. Vale revisar antes de repetir." if ignored

    if stats[:feedback_rate].to_f < 25 && stats[:total_memories].to_i.positive?
      insights << "Pouco feedback foi registrado. Marcar o que funcionou melhora o aprendizado da plataforma."
    end

    insights.compact.uniq.first(6)
  end

  def insight_for_pattern(pattern)
    return "Aguardando dados suficientes para aprender." if pattern.blank?

    "#{label_for(pattern)} tem #{pattern.success_rate}% de sucesso com confianca #{pattern.confidence_score}%."
  end

  def historical_comparison
    company.replymesh_memories
      .where("created_at >= ?", 14.days.ago)
      .group("DATE(created_at)")
      .count
      .sort_by { |date, _count| date.to_s }
      .map { |date, count| { date: date.to_s, memories: count } }
  rescue StandardError
    []
  end

  def global_learning
    ReplymeshLearning
      .select("pattern_type, pattern_key, SUM(success_count) AS successes, SUM(failure_count) AS failures, SUM(ignore_count) AS ignored")
      .group(:pattern_type, :pattern_key)
      .order(Arel.sql("SUM(success_count) DESC"))
      .limit(8)
      .map do |row|
        total = row.successes.to_i + row.failures.to_i + row.ignored.to_i
        {
          pattern_type: row.pattern_type,
          pattern_key: sanitize_text(row.pattern_key),
          success_rate: percentage(row.successes.to_i, [total, 1].max),
          sample: total
        }
      end
  rescue StandardError
    []
  end

  def serialize_collection(patterns)
    patterns.map { |pattern| serialize_pattern(pattern) }
  end

  def serialize_pattern(pattern)
    {
      id: pattern.id,
      source: pattern.source,
      pattern_type: pattern.pattern_type,
      pattern_key: sanitize_text(pattern.pattern_key),
      label: label_for(pattern),
      success_count: pattern.success_count,
      failure_count: pattern.failure_count,
      ignore_count: pattern.ignore_count,
      confidence_score: pattern.confidence_score,
      success_rate: pattern.success_rate,
      ignore_rate: pattern.ignore_rate,
      updated_at: pattern.updated_at&.iso8601
    }
  end

  def label_for(pattern)
    return nil if pattern.blank?

    key = sanitize_text(pattern.pattern_key).presence || "padrao"
    type = sanitize_text(pattern.pattern_type).presence || "aprendizado"
    "#{type.humanize}: #{key}"
  end

  def percentage(value, total)
    return 0.0 if total.to_i.zero?

    ((value.to_f / total.to_f) * 100).round(1)
  end

  def normalize_pattern_title(value)
    safe_key(value, fallback: nil)&.first(80)
  end

  def safe_key(value, fallback:)
    text = sanitize_text(value).to_s
    text = fallback.to_s if text.blank? && fallback.present?
    text.parameterize.presence || text.downcase.presence
  end

  def sanitize_text(value, limit: 160)
    value.to_s
      .gsub(/\b[\w.+-]+@[\w.-]+\.\w+\b/, "[email]")
      .gsub(/\b\d{10,14}\b/, "[numero]")
      .gsub(/\s+/, " ")
      .strip
      .first(limit)
  end

  def normalize_metadata(metadata)
    (metadata || {}).with_indifferent_access
  rescue StandardError
    {}
  end

  def instrument(payload, started_at)
    ActiveSupport::Notifications.instrument(
      "replymesh.learning_engine",
      company_id: company.id,
      duration_ms: ((monotonic_time - started_at) * 1000).round(2),
      learning_score: payload[:learning_score],
      memory_count: payload.dig(:summary, :total_memories),
      pattern_count: payload.dig(:summary, :total_patterns)
    )
  rescue StandardError
    nil
  end

  def fallback_payload(error)
    {
      generated_at: now.iso8601,
      learning_score: 0,
      summary: {
        learning_score: 0,
        total_memories: 0,
        total_patterns: 0,
        success_rate: 0,
        ignored_rate: 0,
        feedback_rate: 0,
        strongest_pattern: "Indisponivel",
        strongest_learning: "O Learning Engine nao conseguiu consolidar os dados agora."
      },
      learned_insights: [],
      patterns: [],
      recommendations_that_work: [],
      ignored_recommendations: [],
      historical_comparison: [],
      global_learning: [],
      error: error.message,
      source: "learning_engine_service"
    }
  end

  def monotonic_time
    Process.clock_gettime(Process::CLOCK_MONOTONIC)
  end
end
