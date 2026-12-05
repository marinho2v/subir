class CreateExpenses < ActiveRecord::Migration[8.1]
  def change
    create_table :expenses do |t|
      t.references :company, null: false, foreign_key: true
      t.references :cash_session, foreign_key: true
      t.references :responsible, foreign_key: { to_table: :users }
      t.references :created_by, foreign_key: { to_table: :users }
      t.references :cash_movement, foreign_key: true
      t.string :description, null: false
      t.string :category, null: false
      t.integer :amount_cents, null: false
      t.date :expense_date, null: false
      t.string :payment_method, null: false
      t.boolean :affects_physical_cash, null: false, default: false
      t.text :notes
      t.timestamps
    end

    add_index :expenses, [:company_id, :expense_date]
    add_index :expenses, [:company_id, :category]
  end
end
