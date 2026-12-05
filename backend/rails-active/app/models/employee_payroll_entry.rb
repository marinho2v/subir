class EmployeePayrollEntry < ApplicationRecord
  TYPES = %w[advance salary bonus discount meal adjustment].freeze
  DIRECTIONS = %w[debit credit].freeze

  belongs_to :company
  belongs_to :employee
  belongs_to :created_by, class_name: "User", optional: true

  validates :entry_type, inclusion: { in: TYPES }
  validates :direction, inclusion: { in: DIRECTIONS }
  validates :amount_cents, numericality: { only_integer: true, greater_than: 0 }
  validates :entry_date, presence: true

  scope :recent, -> { order(entry_date: :desc, created_at: :desc) }
end
