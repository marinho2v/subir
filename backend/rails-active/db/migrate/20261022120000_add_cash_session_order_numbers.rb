class AddCashSessionOrderNumbers < ActiveRecord::Migration[8.1]
  def change
    add_reference :orders, :cash_session, foreign_key: { on_delete: :nullify }
    add_column :orders, :session_order_number, :bigint

    add_index :orders, %i[company_id cash_session_id session_order_number],
              unique: true,
              where: "cash_session_id IS NOT NULL AND session_order_number IS NOT NULL",
              name: "unique_session_order_number"
  end
end
