require "rails_helper"

RSpec.describe OrderStatusService do
  let!(:company) { create_company(slug: "order-status-test-#{SecureRandom.hex(3)}") }
  let!(:order) { create_order(company: company) }

  it "keeps acceptance available when the WhatsApp template is disabled" do
    WhatsappTemplate.create!(
      company: company,
      template_key: "pedido_aceito",
      title: "Aceito",
      message: "Pedido aceito",
      enabled: false
    )

    result = described_class.call(
      order: order,
      new_status: "accepted",
      skip_side_effects: true
    )

    expect(result).to be_success
    expect(result.order.status).to eq("accepted")
  end

  it "keeps the kitchen flow available when WhatsApp status templates are disabled" do
    WhatsappTemplate.create!(
      company: company,
      template_key: "pedido_em_preparo",
      title: "Em preparo",
      message: "Pedido em preparo",
      enabled: false
    )
    order.update!(status: "accepted", order_type: "delivery")

    expect(described_class.allowed_next_statuses(order: order)).to contain_exactly("preparing", "cancelled")

    result = described_class.call(
      order: order,
      new_status: "preparing",
      skip_side_effects: true
    )

    expect(result).to be_success
    expect(result.order.status).to eq("preparing")
  end

  it "cancels pending pickup orders" do
    pickup_order = create_order(
      company: company,
      customer: order.customer,
      status: "pending",
      order_type: "pickup"
    )

    expect(WhatsappStatusDispatcher).to receive(:call).with(
      order: pickup_order,
      status: "cancelled",
      user: nil
    )

    result = described_class.call(
      order: pickup_order,
      new_status: "cancelled",
      skip_side_effects: true
    )

    expect(result).to be_success
    expect(result.order.status).to eq("cancelled")
    expect(result.order.cancelled_at).to be_present
  end

  it "normalizes canceled spelling and cancels assigned motoboy delivery" do
    motoboy_user = create_user(email: "delivery-cancel-moto@example.com", role: "motoboy")
    motoboy = Motoboy.create!(
      company: company,
      user: motoboy_user,
      name: "Moto Cancel",
      phone: "21999998888",
      active: true,
      is_available: true
    )
    delivery_order = create_order(
      company: company,
      customer: order.customer,
      status: "out_for_delivery",
      order_type: "delivery"
    )
    delivery_order.update!(motoboy: motoboy, delivery_status: "on_the_way", delivery_fee_cents: 600)
    DeliveryHistory.create!(
      company: company,
      order: delivery_order,
      motoboy: motoboy,
      status: "on_the_way",
      assigned_at: 10.minutes.ago
    )

    result = described_class.call(
      order: delivery_order,
      new_status: "canceled",
      skip_side_effects: false
    )

    expect(result).to be_success
    expect(result.order.status).to eq("cancelled")
    expect(result.order.delivery_status).to eq("cancelled")
    expect(result.order.delivery_history.status).to eq("cancelled")
  end

  it "enables the cancellation message for new companies" do
    WhatsappTemplate.sync_defaults_for!(company)

    template = company.whatsapp_templates.find_by!(template_key: "pedido_cancelado")
    expect(template).to be_enabled
  end

  it "changes status normally and returns a manual WhatsApp preview" do
    create_store(company).update!(whatsapp_mode: "manual")
    WhatsappTemplate.create!(
      company: company,
      template_key: "pedido_aceito",
      title: "Aceito",
      message: "Pedido {{numero_pedido}} aceito",
      enabled: true
    )

    result = described_class.call(
      order: order,
      new_status: "accepted",
      skip_side_effects: true
    )

    expect(result).to be_success
    expect(result.order.status).to eq("accepted")
    expect(result.whatsapp.sent).to be(false)
    expect(result.whatsapp.manual_preview[:available]).to be(true)
  end

  it "grants slot plays when completion skips legacy side effects" do
    company.create_game_setting!(
      active_game: "slot",
      minimum_order_cents: 2_000,
      increment_cents: 2_000,
      plays_per_increment: 2
    )
    order.update!(status: "accepted", order_type: "pickup", total_cents: 5_500, subtotal_cents: 5_500)

    result = described_class.call(order: order, new_status: "completed", skip_side_effects: true)

    expect(result).to be_success
    session = company.game_sessions.find_by!(order: order, game_type: "slot")
    expect(session.credits_granted).to eq(4)
    expect(GameCenterService.grant_for_order(order.reload)[:created]).to eq(0)
    expect(company.game_sessions.where(order: order, game_type: "slot").count).to eq(1)
  end

  it "records a cash sale when completion skips auxiliary side effects" do
    CashService.open_session(company: company, user: nil)
    order.update!(status: "accepted", order_type: "pickup", payment_method: "money",
                  payment_status: "pending", total_cents: 6_900, subtotal_cents: 6_900)

    result = described_class.call(order: order, new_status: "completed", skip_side_effects: true)

    expect(result).to be_success
    expect(order.reload.payment_status).to eq("paid")
    expect(order.cash_movements.where(movement_type: "sale_cash").count).to eq(1)
    expect(order.cash_movements.where(movement_type: "sale_cash").sum(:amount_cents)).to eq(6_900)
    expect(GameCenterService.grant_for_order(order.reload)[:created]).to eq(0)
  end

  it "does not complete a cashable order without an open cash session" do
    order.update!(status: "ready", order_type: "pickup", payment_method: "money", payment_status: "pending")
    allow(WhatsappStatusDispatcher).to receive(:call)

    result = described_class.call(order: order, new_status: "completed", skip_side_effects: false)

    expect(result).not_to be_success
    expect(result.error).to match(/Nenhum caixa aberto/)
    expect(order.reload.status).to eq("ready")
    expect(order.cash_movements).to be_empty
  end

  it "reverses a payment when a financially recorded order is cancelled" do
    CashService.open_session(company: company, user: create_user(email: "cash-cancel@example.com"))
    order.update!(status: "ready", order_type: "delivery", payment_method: "money", payment_status: "pending")
    expect(CashService.record_payment(order: order, user: nil)).to be_success
    allow(WhatsappStatusDispatcher).to receive(:call)

    result = described_class.call(order: order.reload, new_status: "cancelled", skip_side_effects: false)

    expect(result).to be_success
    expect(result.order.status).to eq("cancelled")
    expect(result.order.payment_status).to eq("refunded")
    expect(CashMovement.where(order: order, movement_type: "refund").count).to eq(1)
  end

  it "refunds an approved Pix before finalization without creating a cash movement" do
    company.store_setting.update!(mercadopago_enabled: true, mercadopago_access_token: "APP_USR-test-token")
    order.update!(status: "accepted", order_type: "delivery", payment_method: "pix",
                  payment_status: "paid", external_payment_id: "mp-payment-123")
    allow(WhatsappStatusDispatcher).to receive(:call)
    mp_result = MercadoPagoPixService::Result.new(success?: true, payment_id: "mp-payment-123", status: "refunded")
    service = instance_double(MercadoPagoPixService, refund_payment: mp_result)
    allow(MercadoPagoPixService).to receive(:new).and_return(service)

    result = described_class.call(order: order.reload, new_status: "cancelled", skip_side_effects: false)

    expect(result).to be_success
    expect(result.order.status).to eq("cancelled")
    expect(result.order.payment_status).to eq("refunded")
    expect(order.reload.cash_movements).to be_empty
    expect(service).to have_received(:refund_payment).with(payment_id: "mp-payment-123", order: order)
  end
end
