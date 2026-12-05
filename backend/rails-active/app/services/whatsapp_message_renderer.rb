class WhatsappMessageRenderer
  STATUS_LABELS = {
    "pending" => "Pedido recebido",
    "accepted" => "Aceito",
    "preparing" => "Em preparo",
    "ready" => "Pronto",
    "out_for_delivery" => "Saiu para entrega",
    "completed" => "Finalizado",
    "cancelled" => "Cancelado"
  }.freeze

  PAYMENT_LABELS = {
    "money" => "Dinheiro",
    "pix" => "Pix",
    "card_on_delivery" => "Cartao na entrega"
  }.freeze

  def self.render(template:, order:)
    new(template: template, order: order).render
  end

  def initialize(template:, order:)
    @template = template.to_s
    @order = order
  end

  def render
    rendered = @template.gsub(/\{\{?\s*([a-zA-Z0-9_]+)\s*\}?\}/) do |match|
      context.fetch(Regexp.last_match(1), match).to_s
    end.strip

    # A mensagem de roleta acompanha a confirmacao de finalizacao mesmo
    # quando a empresa usa um template antigo sem o placeholder novo.
    if wheel_message.present? && !@template.match?(/\{\{?\s*mensagem_roleta\s*\}?\}/)
      rendered = [rendered, wheel_message].compact_blank.join("\n\n")
    end

    if pix_expired?
      rendered = [rendered, "⚠️ O pagamento Pix não foi identificado em até 5 minutos, então o pedido foi cancelado automaticamente. Se ainda quiser, faça um novo pedido."]
        .compact_blank.join("\n\n")
    end

    rendered
  end

  private

  def context
    @context ||= {
      "nome_cliente" => @order.customer_name.presence || "Cliente",
      "customer_name" => @order.customer_name.presence || "Cliente",
      "cliente" => @order.customer_name.presence || "Cliente",
      "numero_pedido" => @order.order_number,
      "order_number" => @order.order_number,
      "telefone_cliente" => @order.customer_whatsapp.presence || @order.customer_phone,
      "status_pedido" => STATUS_LABELS[@order.status] || @order.status,
      "status" => STATUS_LABELS[@order.status] || @order.status,
      "valor_total" => money(@order.total_cents),
      "total" => money(@order.total_cents),
      "subtotal" => money(@order.subtotal_cents),
      "taxa_entrega" => money(@order.delivery_fee_cents),
      "desconto" => money(@order.discount_cents),
      "forma_pagamento" => PAYMENT_LABELS[@order.payment_method] || @order.payment_method,
      "pagamento" => PAYMENT_LABELS[@order.payment_method] || @order.payment_method,
      "endereco" => address,
      "referencia" => @order.reference,
      "observacoes" => @order.notes,
      "nome_loja" => store_name,
      "store_name" => store_name,
      "telefone_loja" => @order.company.store_setting&.whatsapp.presence || @order.company.store_setting&.whatsapp_number,
      "mensagem_roleta" => wheel_message
    }
  end

  def wheel_message
    return "" unless @order.completed? && @order.customer
    return "" unless FeatureGate.enabled?(@order.company, "roulette")
    return "" unless GameCenterService.setting_for(@order.company).active_game == "wheel"

    spins = WheelSpin.where(order_id: @order.id, source: "order_completed").available.count
    return "" unless spins.positive?

    link = "https://#{public_store_domain}/roleta"
    quantity = spins == 1 ? "um giro" : "#{spins} giros"
    "🎡 Você recebeu #{quantity} na roleta para concorrer a prêmios!\nAcesse: #{link}"
  end

  def pix_expired?
    @order.payment_method.to_s == "pix" && @order.payment_status.to_s == "expired" && @order.cancelled?
  end

  def public_store_domain
    custom_domain = @order.company.domains.where(status: "active")
                     .pluck(:domain)
                     .find { |domain| !domain.to_s.end_with?(".replymesh.cloud") }
    custom_domain.presence || @order.company.primary_domain.presence || "#{@order.company.slug}.replymesh.cloud"
  end

  def store_name
    setting = @order.company.store_setting
    setting&.store_name.presence || setting&.company_name.presence || @order.company.name
  end

  def address
    return "Retirada no local" unless @order.delivery?

    [
      [@order.street, @order.number].compact_blank.join(", "),
      @order.complement,
      @order.neighborhood,
      [@order.city, @order.state].compact_blank.join(" - "),
      @order.zip_code
    ].compact_blank.join(", ")
  end

  def money(cents)
    format("%.2f", cents.to_i / 100.0).tr(".", ",")
  end
end
