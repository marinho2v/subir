require "rails_helper"

RSpec.describe CashService do
  let!(:company) { create_company(slug: "cash-rules-#{SecureRandom.hex(3)}") }
  let!(:user) { create_user(email: "cash-rules@example.com") }

  before do
    assign_plan(company, slug: "start")
    create_store(company)
  end

  it "keeps sale value and troco audit separate without subtracting troco twice" do
    session = described_class.open_session(company: company, user: user, opening_amount_cents: 2_000).data
    order = create_order(
      company: company,
      order_type: "pos",
      payment_method: "money",
      payment_status: "pending",
      total_cents: 10_000
    )
    order.update!(needs_change: true, change_for_cents: 15_000)

    result = described_class.record_payment(order: order, user: user)

    expect(result).to be_success
    expect(CashMovement.find_by!(order: order, movement_type: "sale_cash").amount_cents).to eq(10_000)
    expect(CashMovement.find_by!(order: order, movement_type: "change_given").amount_cents).to eq(5_000)
    expect(described_class.calculate_expected_balance(session.reload)).to eq(12_000)
    expect(order.reload.payment_status).to eq("paid")
  end

  it "does not record a sale before the order is finalized" do
    described_class.open_session(company: company, user: user)
    order = create_order(company: company, order_type: "delivery", payment_method: "money",
                         payment_status: "pending", total_cents: 4_000)

    result = described_class.record_payment(order: order, user: user)

    expect(result).not_to be_success
    expect(result.error).to match(/finalizado/)
    expect(order.cash_movements).to be_empty
    expect(order.reload.financial_recorded_at).to be_nil
  end

  it "includes manual adjustment and platform cash sales in the physical balance" do
    session = described_class.open_session(company: company, user: user, opening_amount_cents: 2_000).data
    described_class.add_movement(session: session, movement_type: "adjustment", amount_cents: 1_000, user: user)
    described_class.add_movement(session: session, movement_type: "sale_other", amount_cents: 3_000,
                                 affects_physical_cash: true, user: user)

    expect(described_class.calculate_expected_balance(session.reload)).to eq(6_000)
  end

  it "records iFood and 99 sales without increasing the physical drawer" do
    session = described_class.open_session(company: company, user: user, opening_amount_cents: 2_000).data

    described_class.add_movement(session: session, movement_type: "sale_ifood", amount_cents: 900_000,
                                 affects_physical_cash: true, origin: "ifood", user: user, notes: "Fechamento iFood")
    described_class.add_movement(session: session, movement_type: "sale_99food", amount_cents: 150_000,
                                 origin: "99food", user: user, notes: "Fechamento 99")

    expect(session.cash_movements.where(movement_type: %w[sale_ifood sale_99food]).pluck(:affects_physical_cash))
      .to all(be(false))
    expect(described_class.calculate_expected_balance(session.reload)).to eq(2_000)
  end

  it "creates one idempotent refund linked to the original payment" do
    session = described_class.open_session(company: company, user: user).data
    order = create_order(company: company, order_type: "delivery", payment_method: "money", payment_status: "pending", total_cents: 4_000)
    described_class.record_payment(order: order, user: user)

    first = described_class.refund_payment(order: order.reload, user: user)
    second = described_class.refund_payment(order: order.reload, user: user)

    expect(first).to be_success
    expect(second).to be_success
    expect(CashMovement.where(order: order, movement_type: "refund").count).to eq(1)
    expect(CashMovement.find_by!(order: order, movement_type: "refund").amount_cents).to eq(4_000)
    expect(order.reload.payment_status).to eq("refunded")
    expect(described_class.calculate_expected_balance(session.reload)).to eq(0)
  end

  it "keeps Pix and card refunds out of the physical drawer" do
    %w[pix card_on_delivery].each do |payment_method|
      company = create_company(slug: "refund-#{payment_method}-#{SecureRandom.hex(3)}")
      assign_plan(company, slug: "start")
      create_store(company)
      session = described_class.open_session(company: company, user: user, opening_amount_cents: 2_000).data
      order = create_order(company: company, order_type: "delivery", payment_method: payment_method,
                           payment_status: "pending", total_cents: 4_000)

      expect(described_class.record_payment(order: order, user: user)).to be_success
      expect(described_class.refund_payment(order: order.reload, user: user)).to be_success
      expect(described_class.refund_payment(order: order.reload, user: user)).to be_success

      original = order.cash_movements.where(movement_type: %w[sale_pix sale_card]).first
      refund = order.cash_movements.find_by!(movement_type: "refund")
      expect(original.affects_physical_cash).to be(false)
      expect(refund.affects_physical_cash).to be(false)
      expect(order.cash_movements.where(movement_type: "refund").count).to eq(1)
      expect(described_class.calculate_expected_balance(session.reload)).to eq(2_000)
    end
  end

  it "applies the same cash and change rule to delivery orders" do
    session = described_class.open_session(company: company, user: user, opening_amount_cents: 2_000).data
    order = create_order(company: company, order_type: "delivery", payment_method: "money",
                         payment_status: "pending", total_cents: 10_000)
    order.update!(needs_change: true, change_for_cents: 15_000)

    expect(described_class.record_payment(order: order, user: user)).to be_success
    expect(order.cash_movements.find_by!(movement_type: "sale_cash").amount_cents).to eq(10_000)
    expect(order.cash_movements.find_by!(movement_type: "change_given").amount_cents).to eq(5_000)
    expect(described_class.calculate_expected_balance(session.reload)).to eq(12_000)
  end

  it "requires a justification for a closing difference" do
    session = described_class.open_session(company: company, user: user, opening_amount_cents: 2_000).data

    without_notes = described_class.close_session(session: session, user: user, counted_cents: 1_900)
    expect(without_notes).not_to be_success
    expect(session.reload.status).to eq("open")

    with_notes = described_class.close_session(session: session, user: user, counted_cents: 1_900,
                                               closing_notes: "Conferência encontrou falta de R$ 1,00")
    expect(with_notes).to be_success
    expect(with_notes.data.difference_cents).to eq(-100)
  end
end
