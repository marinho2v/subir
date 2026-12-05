class AddMarketingCampaignMedia < ActiveRecord::Migration[7.0]
  def change
    add_column :marketing_campaigns, :image_url, :text
    add_column :marketing_campaigns, :button_text, :string
    add_column :marketing_campaigns, :button_url, :text
    add_column :marketing_campaigns, :footer_text, :text
  end
end
