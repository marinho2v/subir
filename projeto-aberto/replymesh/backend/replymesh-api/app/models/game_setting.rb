class GameSetting < ApplicationRecord
  include ReplymeshCacheInvalidation

  GAMES = %w[wheel slot none].freeze

  belongs_to :company

  validates :active_game, inclusion: { in: GAMES }
  validates :minimum_order_cents, numericality: { greater_than_or_equal_to: 0 }
  validates :increment_cents, :plays_per_increment, numericality: { greater_than: 0 }

  invalidates_replymesh_cache :promotions, :dashboard, :replymesh_game_cache

  def credits_for(order)
    amount = count_shipping? ? order.total_cents.to_i : order.subtotal_cents.to_i
    return 0 if amount < minimum_order_cents

    (amount / increment_cents).floor * plays_per_increment
  end
end
