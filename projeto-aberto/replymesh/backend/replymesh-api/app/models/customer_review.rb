class CustomerReview < ApplicationRecord
  STATUSES = %w[pending approved hidden rejected].freeze
  belongs_to :company
  belongs_to :order
  belongs_to :customer, optional: true
  validates :rating, inclusion: { in: 1..5 }
  validates :customer_name, :customer_phone, :status, presence: true
  validates :status, inclusion: { in: STATUSES }
  validates :comment, length: { maximum: 1000 }, allow_blank: true
  validates :order_id, uniqueness: true
  before_validation :copy_customer_snapshot
  before_save :set_publication_time
  scope :approved, -> { where(status: "approved") }
  scope :recent, -> { order(created_at: :desc) }
  private
  def copy_customer_snapshot
    return unless order
    self.customer ||= order.customer
    self.customer_name = order.customer_name.presence || order.customer&.full_name.presence || customer_name.presence || "Cliente"
    self.customer_phone = order.customer_phone.presence || order.customer&.phone.presence || customer_phone
  end
  def set_publication_time
    self.published_at = status == "approved" ? (published_at || Time.current) : nil
  end
end
