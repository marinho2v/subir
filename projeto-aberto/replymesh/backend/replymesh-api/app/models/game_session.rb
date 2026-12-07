class GameSession < ApplicationRecord
  belongs_to :company
  belongs_to :customer, optional: true
  belongs_to :order, optional: true
  has_many :game_spins, dependent: :destroy

  validates :game_type, inclusion: { in: %w[wheel slot] }
  validates :status, inclusion: { in: %w[active exhausted expired] }

  scope :available, -> { where(status: "active").where("credits_used < credits_granted").where("expires_at IS NULL OR expires_at >= ?", Time.current) }

  def remaining_credits
    [credits_granted.to_i - credits_used.to_i, 0].max
  end
end
