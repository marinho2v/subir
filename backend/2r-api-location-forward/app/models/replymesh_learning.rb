# frozen_string_literal: true

class ReplymeshLearning < ApplicationRecord
  include ReplymeshCacheInvalidation

  self.table_name = "replymesh_learning"

  PATTERN_TYPES = %w[source memory_type priority feedback status recommendation category].freeze

  invalidates_replymesh_cache :dashboard, :learning_engine

  belongs_to :company

  validates :source, :pattern_type, :pattern_key, presence: true
  validates :pattern_type, inclusion: { in: PATTERN_TYPES }, allow_blank: true
  validates :success_count, :failure_count, :ignore_count,
            numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validates :confidence_score,
            numericality: { only_integer: true, greater_than_or_equal_to: 0, less_than_or_equal_to: 100 }
  validates :pattern_key, uniqueness: { scope: %i[company_id source pattern_type] }

  scope :strongest, -> { order(confidence_score: :desc, success_count: :desc, updated_at: :desc) }
  scope :successful, -> { where("success_count > failure_count AND success_count > ignore_count") }
  scope :ignored, -> { where("ignore_count > success_count AND ignore_count > failure_count") }

  def total_count
    success_count.to_i + failure_count.to_i + ignore_count.to_i
  end

  def success_rate
    return 0.0 if total_count.zero?

    ((success_count.to_f / total_count) * 100).round(1)
  end

  def ignore_rate
    return 0.0 if total_count.zero?

    ((ignore_count.to_f / total_count) * 100).round(1)
  end
end
