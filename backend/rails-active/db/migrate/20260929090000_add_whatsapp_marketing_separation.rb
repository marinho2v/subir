class AddWhatsappMarketingSeparation < ActiveRecord::Migration[7.0]
  def change
    add_column :whatsapp_instances, :purpose, :string, null: false, default: "primary"
    add_index :whatsapp_instances, [:company_id, :purpose]
    add_column :customers, :marketing_opted_out_at, :datetime
    add_index :customers, [:company_id, :marketing_opted_out_at]
    add_column :marketing_message_logs, :whatsapp_instance_id, :bigint
    add_index :marketing_message_logs, :whatsapp_instance_id
  end
end
