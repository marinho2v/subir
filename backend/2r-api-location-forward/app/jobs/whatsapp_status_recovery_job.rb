class WhatsappStatusRecoveryJob < ApplicationJob
  queue_as :default

  RECOVERY_WINDOW = 6.hours

  def perform(whatsapp_instance_id)
    instance = WhatsappInstance.includes(:company).find_by(id: whatsapp_instance_id)
    return unless instance&.status == "connected"

    skipped_logs(instance).find_each do |log|
      metadata = log.metadata_json || {}
      order = Order.find_by(id: metadata["order_id"], company_id: instance.company_id)
      status = metadata["status"].to_s
      next unless order && WhatsappTemplate.template_key_for_status(status)

      WhatsappStatusDispatcher.call(order: order, status: status)
    rescue StandardError => e
      Rails.logger.warn("WhatsApp status recovery failed log_id=#{log.id} error=#{e.class}")
    end
  end

  private

  def skipped_logs(instance)
    WhatsappLog.where(
      company_id: instance.company_id,
      level: "info"
    ).where("metadata_json ->> 'skipped_reason' = ?", "instancia nao conectada")
      .where("created_at >= ?", RECOVERY_WINDOW.ago)
      .order(:created_at)
  end
end
