require "rails_helper"

RSpec.describe "Game rewards", type: :request do
  let!(:company) { create_company(name: "Game Reward API") }
  let!(:user) { create_user(email: "game-reward@example.com") }
  let(:headers) { auth_headers(user, company: company) }

  before do
    host! "localhost"
    add_member(user, company)
    assign_plan(company, slug: "pro")
    CompanyFeatureOverride.create!(company: company, feature_key: "roulette", mode: "allow", created_by: user)
  end

  it "creates a reward through the tenant-protected endpoint" do
    post "/api/v1/store/game_rewards", params: {
      game_reward: {
        name: "Hambúrguer 10% OFF", symbol: "🍔", color: "#facc15",
        reward_type: "percentage", reward_value: 10, chance_weight: 25,
        coupon_valid_days: 7, minimum_order_cents: 0, max_total_wins: 10,
        sort_order: 1, is_active: true
      }
    }, headers: headers, as: :json

    expect(response).to have_http_status(:created)
    expect(json.dig("reward", "company_id")).to be_nil
    reward = company.game_rewards.find(json.dig("reward", "id"))
    expect(reward.name).to eq("Hambúrguer 10% OFF")
    expect(reward.symbol).to eq("🍔")
  end
end
