require "rails_helper"

RSpec.describe SlotMachineService do
  let!(:company) { create_company(name: "Slot QA") }
  let!(:customer) { create_customer(company) }
  let!(:order) { create_order(company: company, customer: customer, status: "completed", total_cents: 4_000) }

  before do
    company.create_game_setting!(active_game: "slot", minimum_order_cents: 2_000, increment_cents: 2_000, plays_per_increment: 2)
  end

  def create_reward(type:, value:, name:)
    company.game_rewards.create!(name: name, symbol: "🍔", reward_type: type, reward_value: value, chance_weight: 100, coupon_valid_days: 7, max_total_wins: 1)
  end

  it "creates percentage reward, grants credits, generates a valid coupon and is idempotent" do
    create_reward(type: "percentage", value: 10, name: "10% OFF")
    grant = GameCenterService.grant_for_order(order)
    key = SecureRandom.uuid
    first = described_class.new(company: company).play(phone: customer.phone, request_key: key)
    repeated = described_class.new(company: company).play(phone: customer.phone, request_key: key)
    coupon = Coupon.find(first.payload[:coupon]["id"])
    validation = CouponValidationService.call(company: company, code: coupon.code, order_total_cents: 5_000, customer: customer)

    expect(grant[:created]).to eq(4)
    expect(first).to be_success
    expect(validation).to be_valid
    expect(validation.discount_cents).to eq(500)
    expect(coupon.expires_at).to be_within(5.seconds).of(7.days.from_now)
    expect(coupon.max_uses).to eq(1)
    expect(repeated.payload[:spin_id]).to eq(first.payload[:spin_id])
    expect(company.game_spins.where(request_key: key).count).to eq(1)
    expect(company.game_sessions.first.credits_used).to eq(1)
  end

  it "creates and applies a fixed-value reward" do
    create_reward(type: "fixed", value: 12, name: "R$ 12 OFF")
    GameCenterService.grant_for_order(order)
    result = described_class.new(company: company).play(phone: customer.phone, request_key: SecureRandom.uuid)
    coupon = Coupon.find(result.payload[:coupon]["id"])
    validation = CouponValidationService.call(company: company, code: coupon.code, order_total_cents: 5_000, customer: customer)

    expect(result).to be_success
    expect(validation).to be_valid
    expect(validation.discount_cents).to eq(1_200)
  end

  it "rejects an expired or exhausted coupon" do
    coupon = company.coupons.create!(customer: customer, code: "SLOTEXPIRED", title: "Expirado", discount_type: "percentage", discount_value: 10, max_uses: 1, used_count: 1, starts_at: 2.days.ago, expires_at: 1.day.ago, is_active: true, is_single_use_per_customer: true, source: "game_slot")
    result = CouponValidationService.call(company: company, code: coupon.code, order_total_cents: 5_000, customer: customer)
    expect(result).not_to be_valid
  end

  it "uses shipping only when configured" do
    order.update!(subtotal_cents: 1_500, delivery_fee_cents: 500, total_cents: 2_000)
    expect(company.game_setting.credits_for(order)).to eq(0)
    company.game_setting.update!(count_shipping: true)
    expect(company.game_setting.credits_for(order)).to eq(2)
  end
end
