class CreateCustomerReviews < ActiveRecord::Migration[8.0]
  def change
    add_column :store_settings, :reviews_enabled, :boolean, null: false, default: false unless column_exists?(:store_settings, :reviews_enabled)
    create_table :customer_reviews do |t|
      t.references :company, null: false, foreign_key: true
      t.references :order, null: false, foreign_key: true
      t.references :customer, foreign_key: true
      t.integer :rating, null: false
      t.text :comment
      t.string :customer_name, null: false
      t.string :customer_phone, null: false
      t.string :status, null: false, default: "approved"
      t.datetime :published_at
      t.timestamps
    end
    add_index :customer_reviews, :order_id, unique: true
    add_index :customer_reviews, [:company_id, :status, :created_at], name: "idx_customer_reviews_company_status_created"
  end
end
