# frozen_string_literal: true

class ReplymeshMemory < ApplicationRecord
  self.table_name = "replymesh_memory"

  include ReplymeshCacheInvalidation

  SOURCES = %w[
    brain
    strategy
    customer
    product
    marketing
    decision
    recommendation
  ].freeze

  MEMORY_TYPES = %w[
    strategy
    customer
    product
    marketing
    decision
    recommendation
  ].freeze

  STATUSES = %w[waiting executed ignored failed archived].freeze

  FEEDBACK_OPTIONS = [
    "Funcionou",
    "Nao funcionou",
    "Ignorado",
    "Executado parcialmente"
  ].freeze

  invalidates_replymesh_cache :dashboard, :intelligence_memory, :learning_engine

  belongs_to :company

  validates :source, :memory_type, :title, :status, presence: true
  validates :source, inclusion: { in: SOURCES }
  validates :memory_type, inclusion: { in: MEMORY_TYPES }
  validates :status, inclusion: { in: STATUSES }
  validates :feedback, inclusion: { in: FEEDBACK_OPTIONS }, allow_blank: true
  validates :score, :confidence, :success_score, :impact_score,
            numericality: { only_integer: true, greater_than_or_equal_to: 0, less_than_or_equal_to: 100 },
            allow_nil: true

  scope :recent, -> { order(created_at: :desc) }
  scope :by_source, ->(source) { where(source: source) if source.present? }
  scope :by_memory_type, ->(type) { where(memory_type: type) if type.present? }
  scope :by_status, ->(status) { where(status: status) if status.present? }
end
