class GameSpin < ApplicationRecord
  belongs_to :company
  belongs_to :game_session
  belongs_to :game_reward, optional: true
  belongs_to :customer, optional: true
  belongs_to :order, optional: true
  belongs_to :coupon, optional: true
  has_one :game_slot_result, dependent: :destroy

  validates :game_type, inclusion: { in: %w[wheel slot] }
  validates :request_key, presence: true, uniqueness: { scope: :company_id }
end
