require "rails_helper"

RSpec.describe GameManualGrantService do
  let!(:company) { create_company(slug: "manual-game-#{SecureRandom.hex(2)}") }
  let!(:other_company) { create_company(slug: "other-game-#{SecureRandom.hex(2)}") }
  let!(:operator) { create_user(email: "game-operator-#{SecureRandom.hex(2)}@example.com") }
  let!(:customer) { create_customer(company, phone: "21959099803") }
  let!(:other_customer) { create_customer(other_company, phone: "21959099803") }

  it "grants isolated slot plays to the matching customer" do
    company.create_game_setting!(active_game: "slot")

    result = described_class.call(company: company, operator: operator, phone: "+55 (21) 95909-9803", plays: 4)

    expect(result.customer).to eq(customer)
    expect(result.game_type).to eq("slot")
    expect(result.available).to eq(4)
    expect(company.game_sessions.last.metadata_json).to include("operator_user_id" => operator.id)
    expect(other_company.game_sessions.count).to eq(0)
    expect(other_customer.reload).to be_present
  end

  it "grants wheel spins and blocks an excessive amount" do
    company.create_game_setting!(active_game: "wheel")

    result = described_class.call(company: company, operator: operator, phone: customer.phone, plays: 3)

    expect(result.available).to eq(3)
    expect(company.wheel_spins.where(customer: customer, source: "manual_admin").count).to eq(3)
    expect {
      described_class.call(company: company, operator: operator, phone: customer.phone, plays: 501)
    }.to raise_error(ArgumentError, /entre 1 e 500/)
  end
end
