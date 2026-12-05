class Expense < ApplicationRecord
  scope :for_company, ->(company_id) { where(company_id: company_id) }

  belongs_to :company
  belongs_to :cash_session, optional: true
  belongs_to :responsible, class_name: "User", optional: true
  belongs_to :created_by, class_name: "User", optional: true
  belongs_to :cash_movement, optional: true

  PAYMENT_METHODS = %w[money pix card transfer other].freeze

  validates :description, :category, :expense_date, :payment_method, presence: true
  validates :amount_cents, numericality: { only_integer: true, greater_than: 0 }
  validates :payment_method, inclusion: { in: PAYMENT_METHODS }
end
