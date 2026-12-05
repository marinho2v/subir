class AddMarketingCopyCode < ActiveRecord::Migration[7.0]
  def change
    add_column :marketing_campaigns, :copy_code, :string
  end
end
