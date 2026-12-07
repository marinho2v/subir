class CreateGameCenter < ActiveRecord::Migration[7.1]
  def change
    create_table :game_settings do |t|
      t.references :company, null: false, foreign_key: { on_delete: :cascade }, index: { unique: true }
      t.string :active_game, null: false, default: "wheel"
      t.integer :minimum_order_cents, null: false, default: 2_000
      t.integer :increment_cents, null: false, default: 2_000
      t.integer :plays_per_increment, null: false, default: 2
      t.boolean :count_shipping, null: false, default: false
      t.jsonb :visual_settings, null: false, default: {}
      t.timestamps
    end

    create_table :game_sessions do |t|
      t.references :company, null: false, foreign_key: { on_delete: :cascade }
      t.references :customer, null: true, foreign_key: { on_delete: :cascade }
      t.references :order, null: true, foreign_key: { on_delete: :nullify }
      t.string :game_type, null: false
      t.string :status, null: false, default: "active"
      t.integer :credits_granted, null: false, default: 0
      t.integer :credits_used, null: false, default: 0
      t.datetime :expires_at
      t.jsonb :metadata_json, null: false, default: {}
      t.timestamps
      t.index %i[company_id customer_id game_type status], name: "idx_game_sessions_lookup"
      t.index %i[order_id game_type], unique: true, where: "order_id IS NOT NULL", name: "idx_game_sessions_order_game"
    end

    create_table :game_rewards do |t|
      t.references :company, null: false, foreign_key: { on_delete: :cascade }
      t.string :game_type, null: false, default: "slot"
      t.string :name, null: false
      t.string :symbol, null: false
      t.string :color, null: false, default: "#eab308"
      t.string :reward_type, null: false, default: "percentage"
      t.decimal :reward_value, precision: 10, scale: 2, null: false, default: 0
      t.integer :chance_weight, null: false, default: 5
      t.integer :coupon_valid_days, null: false, default: 7
      t.integer :minimum_order_cents, null: false, default: 0
      t.integer :max_total_wins
      t.integer :current_wins, null: false, default: 0
      t.integer :sort_order, null: false, default: 0
      t.boolean :is_active, null: false, default: true
      t.jsonb :metadata_json, null: false, default: {}
      t.timestamps
      t.index %i[company_id game_type is_active], name: "idx_game_rewards_active"
    end

    create_table :game_spins do |t|
      t.references :company, null: false, foreign_key: { on_delete: :cascade }
      t.references :game_session, null: false, foreign_key: { on_delete: :cascade }
      t.references :game_reward, null: true, foreign_key: { on_delete: :nullify }
      t.references :customer, null: true, foreign_key: { on_delete: :cascade }
      t.references :order, null: true, foreign_key: { on_delete: :nullify }
      t.references :coupon, null: true, foreign_key: { on_delete: :nullify }
      t.string :game_type, null: false
      t.string :status, null: false, default: "played"
      t.string :request_key, null: false
      t.datetime :played_at, null: false
      t.jsonb :result_json, null: false, default: {}
      t.timestamps
      t.index %i[company_id request_key], unique: true
      t.index %i[company_id game_type played_at], name: "idx_game_spins_stats"
    end

    create_table :game_slot_results do |t|
      t.references :company, null: false, foreign_key: { on_delete: :cascade }
      t.references :game_spin, null: false, foreign_key: { on_delete: :cascade }, index: { unique: true }
      t.jsonb :symbols, null: false, default: []
      t.string :winning_symbol
      t.boolean :won, null: false, default: false
      t.timestamps
    end
  end
end
