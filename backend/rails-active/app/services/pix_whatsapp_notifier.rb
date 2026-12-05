class PixWhatsappNotifier
  def self.call(order:, copy_paste:)
    new(order: order, copy_paste: copy_paste).call
  end

  def initialize(order:, copy_paste:)
    @order = order
    @copy_paste = copy_paste.to_s
  end

  def call
    return unless @order&.company
    return unless @order.payment_method.to_s == "pix"
    return if @copy_paste.blank?

    instance = WhatsappInstance.primary_for_company(@order.company)
    return unless instance&.instance_token.present?
    return unless instance.status.to_s == "connected"

    phone = normalize_phone(@order.customer_whatsapp.presence || @order.customer_phone)
    return if phone.blank?

    client = EvolutionGoClient.new(company: @order.company)
    client.send_text(instance.instance_token, phone: phone, message: text_message)
    client.send_text(instance.instance_token, phone: phone, message: copy_paste_message)
  rescue StandardError => e
    Rails.logger.warn("[PixWhatsappNotifier] failed order=#{@order&.id}: #{e.class}: #{e.message}")
    nil
  end

  private

  def text_message
    <<~MESSAGE.strip
      💳 Pagamento Pix

      Olá, #{@order.customer_name.presence || "Cliente"}! Para liberar seu pedido para preparo, faça o pagamento Pix no valor de #{money(@order.total_cents)}.

      ⚠️ O pedido só será preparado depois que o pagamento for confirmado. Se não for pago em até 5 minutos, ele será cancelado automaticamente.

      #{@order.company.store_setting&.store_name.presence || @order.company.name}
    MESSAGE
  end

  def copy_paste_message
    @copy_paste.strip
  end

  def money(cents)
    "R$ #{format('%.2f', cents.to_i / 100.0).tr('.', ',')}"
  end

  def normalize_phone(value)
    digits = value.to_s.gsub(/\D/, "")
    return "" if digits.length < 10
    return digits if digits.start_with?("55") && digits.length >= 12

    "55#{digits}"
  end
end
