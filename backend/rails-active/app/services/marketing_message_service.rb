class MarketingMessageService
  def self.send!(company:, phone:, message:, customer: nil, campaign: nil)
    normalized_phone = phone.to_s.gsub(/\D/, "")
    normalized_phone = "55#{normalized_phone}" unless normalized_phone.start_with?("55")
    raise ArgumentError, "Telefone invalido" unless normalized_phone.match?(/\A55\d{10,11}\z/)

    customer ||= company.customers.find_by(phone: normalized_phone) ||
                 company.customers.find_by(phone: normalized_phone.delete_prefix("55")) ||
                 company.customers.find_by(whatsapp: normalized_phone)

    instance = WhatsappInstance.marketing_for_company(company)
    selection = "marketing"
    unless instance
      instance = WhatsappInstance.primary_for_company(company)
      selection = "primary_fallback"
    end
    raise ArgumentError, "WhatsApp da empresa nao esta configurado" unless instance&.instance_token.present?
    raise ArgumentError, "WhatsApp da empresa esta desconectado" unless instance.status == "connected" || instance.remote_status == "connected"
    raise ArgumentError, "Cliente optou por nao receber marketing" if customer&.marketing_opted_out?

    log = company.marketing_message_logs.create!(
      customer: customer, marketing_campaign: campaign, whatsapp_instance: instance,
      phone: normalized_phone, message: message.to_s.strip, status: "pending", provider: "evolution",
      metadata: { instance_selection: selection, whatsapp_instance_id: instance.id }
    )
    rendered_message = campaign_message(message, campaign)
    client = EvolutionGoClient.new(company: company)
    result = if campaign&.image_url.present?
               client.send_media(
                 instance.instance_token,
                 phone: normalized_phone,
                 url: campaign.image_url,
                 caption: rendered_message,
                 type: "image"
               )
             else
               client.send_text(instance.instance_token, phone: normalized_phone, message: rendered_message)
             end
    if campaign&.copy_code.present? || campaign&.button_url.present?
      buttons = []
      buttons << { type: "copy", displayText: "Copiar cupom", copyCode: campaign.copy_code } if campaign.copy_code.present?
      buttons << { type: "url", displayText: campaign.button_text.presence || "Acessar o site", url: campaign.button_url } if campaign.button_url.present?
      client.send_buttons(
        instance.instance_token,
        phone: normalized_phone,
        title: campaign.title.presence || "Oferta",
        description: campaign.image_url.present? ? "Escolha uma opcao:" : message.to_s.strip,
        # Evolution rejects interactive buttons without a footer; keep the
        # fallback short so an optional campaign footer never duplicates text.
        footer: campaign.footer_text.presence || "Lanche do 2R",
        buttons: buttons
      ) if buttons.any?
    end
    log.update!(status: "sent", sent_at: Time.current, metadata: { message_id: result[:message_id], mode: result[:mode] })
    log
  rescue StandardError => e
    log&.update!(status: "failed", error_message: e.message.to_s.first(500))
    raise
  end

  def self.campaign_message(message, campaign)
    return message.to_s.strip unless campaign

    text = message.to_s.strip
    has_buttons = campaign.copy_code.present? || campaign.button_url.present?
    if has_buttons
      lines = text.lines.map(&:strip)
      lines.reject! { |line| line == "{cupom}" || line == "{link_loja}" }
      lines.reject! { |line| line.casecmp?(campaign.footer_text.to_s.strip) } if campaign.footer_text.present?
      lines.reject! { |line| line.casecmp?("Acesse:") }
      text = lines.join("\n").strip.gsub(/\n{3,}/, "\n\n")
    end

    parts = [text]
    parts << campaign.footer_text.presence unless has_buttons
    parts.compact_blank.join("\n\n")
  end
end
