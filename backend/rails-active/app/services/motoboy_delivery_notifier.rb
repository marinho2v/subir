class MotoboyDeliveryNotifier
  def self.call(order:, motoboy:, reason:)
    new(order: order, motoboy: motoboy, reason: reason).call
  end

  def initialize(order:, motoboy:, reason:)
    @order = order
    @motoboy = motoboy
    @reason = reason.to_s
  end

  def call
    return unless @motoboy&.active? && @motoboy.phone.present?

    instance = WhatsappInstance.primary_for_company(@order.company)
    return unless instance&.instance_token.present? && instance.status == "connected"
    return if already_notified?

    EvolutionGoClient.new(company: @order.company).send_text(
      instance.instance_token,
      phone: @motoboy.phone,
      message: message
    )

    ActivityLog.create!(
      company: @order.company,
      action: "motoboy_order_notification_sent",
      resource_type: "Order",
      resource_id: @order.id,
      metadata_json: {
        order_number: @order.order_number,
        motoboy_id: @motoboy.id,
        reason: @reason,
        destination_last4: @motoboy.phone.to_s.gsub(/\D/, "").last(4)
      }
    )
  rescue EvolutionGoClient::Error => e
    Rails.logger.warn("Motoboy WhatsApp notification failed: #{e.class} #{e.message}")
  rescue StandardError => e
    Rails.logger.warn("Motoboy notification failed: #{e.class} #{e.message}")
  end

  private

  def already_notified?
    ActivityLog.where(
      company: @order.company,
      action: "motoboy_order_notification_sent",
      resource_type: "Order",
      resource_id: @order.id
    ).where("metadata_json ->> 'motoboy_id' = ? AND metadata_json ->> 'reason' = ?", @motoboy.id.to_s, @reason).exists?
  end

  def message
    <<~MESSAGE.strip
      *Nova entrega #{@reason == "on_the_way" ? "saiu para entrega" : "atribuida"}*

      *Cliente:* #{@order.customer_name.presence || "Não informado"}
      *Telefone:* #{format_phone(@order.customer_phone.presence || @order.customer_whatsapp)}

      *Itens do pedido:*
      #{items_summary}

      *Endereço de entrega:*
      #{delivery_address}

      *Pagamento:* #{payment_label}
      *Total:* #{money(@order.total_cents)}
      *Troco:* #{@order.needs_change ? "Levar troco para #{money(@order.change_for_cents)}" : "Não precisa"}

      #{store_address_line}
      #{location_links}
    MESSAGE
  end

  def delivery_address
    [
      [@order.street, @order.number].compact_blank.join(", "),
      @order.complement,
      @order.neighborhood,
      [@order.city, @order.state].compact_blank.join(" - "),
      @order.reference.presence && "Ref.: #{@order.reference}"
    ].compact_blank.join(", ")
  end

  def items_summary
    items = @order.order_items.reject { |item| item.status.to_s == "cancelled" }
    return "- Nenhum item informado" if items.empty?

    items.map do |item|
      line = "- #{item.quantity}x #{item.product_name}"
      options = Array(item.selected_options).filter_map do |group|
        name = group["group_name"] || group[:group_name] || group["name"] || group[:name]
        values = Array(group["options"] || group[:options]).filter_map do |option|
          option.is_a?(Hash) ? (option["name"] || option[:name]) : option
        end
        name.present? && values.any? ? "#{name}: #{values.join(", ")}" : nil
      end
      line += " (#{options.join(" | ")})" if options.any?
      line += " - Obs.: #{item.notes}" if item.notes.present?
      line
    end.join("\n      ")
  end

  def store_address_line
    setting = @order.company.store_setting
    address = [setting&.address, setting&.city, setting&.state].compact_blank.join(", ")
    address.present? ? "*Loja:* #{address}\n" : ""
  end

  def location_links
    return "" if @order.company.slug.to_s == "bistrojesusteama"

    links = []
    links << "*Localização:* #{@order.google_maps_url}" if @order.google_maps_url.present?
    links << "*Waze:* #{@order.waze_url}" if @order.waze_url.present?
    links.join("\n")
  end

  def payment_label
    label = {
      "money" => "Dinheiro",
      "cash" => "Dinheiro",
      "pix" => "Pix",
      "credit_card" => "Cartão",
      "debit_card" => "Cartão",
      "card_on_delivery" => "Cartão na entrega"
    }[@order.payment_method.to_s] || @order.payment_method.to_s
    @order.payment_method.to_s == "pix" && @order.payment_status.to_s == "paid" ? "Pix (pago)" : label
  end

  def money(cents)
    "R$ #{format("%.2f", cents.to_i / 100.0).tr(".", ",")}"
  end

  def format_phone(phone)
    digits = phone.to_s.gsub(/\D/, "")
    return phone.to_s if digits.length < 10

    "(#{digits[-11, 2]}) #{digits[-9, 5]}-#{digits[-4, 4]}"
  end
end
