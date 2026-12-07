class GameReward < ApplicationRecord
  include ReplymeshCacheInvalidation

  REWARD_TYPES = %w[percentage fixed free_shipping no_prize].freeze
  SYMBOLS = %w[burger pizza soda fries combo delivery coupon gift].freeze

  belongs_to :company
  has_many :game_spins, dependent: :nullify

  validates :game_type, inclusion: { in: %w[slot] }
  validates :name, :symbol, :reward_type, presence: true
  validates :reward_type, inclusion: { in: REWARD_TYPES }
  validates :chance_weight, numericality: { greater_than_or_equal_to: 0 }
  validates :chance_weight, numericality: { less_than_or_equal_to: 100 }
  validates :coupon_valid_days, numericality: { greater_than: 0 }

  scope :active, -> { where(is_active: true) }
  scope :for_company, ->(company_id) { where(company_id: company_id) }
  scope :available, -> { active.where("max_total_wins IS NULL OR current_wins < max_total_wins") }
  scope :canonical_order, -> { order(:sort_order, :id) }

  invalidates_replymesh_cache :promotions, :dashboard, :replymesh_game_cache

  def coupon_discount_type
    reward_type == "no_prize" ? nil : reward_type
  end
end
