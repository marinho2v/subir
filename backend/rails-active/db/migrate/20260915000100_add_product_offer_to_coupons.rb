class AddProductOfferToCoupons < ActiveRecord::Migration[8.1]
  def change
    add_column :coupons, :offer_product_ids, :jsonb, null: false, default: []
  end
end
