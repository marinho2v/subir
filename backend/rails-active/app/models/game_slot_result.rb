class GameSlotResult < ApplicationRecord
  belongs_to :company
  belongs_to :game_spin

  validates :symbols, length: { is: 3 }
end
