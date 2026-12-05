require "rails_helper"

RSpec.describe "Public games", type: :request do
  let!(:company) { create_company(name: "Public Slot", slug: "public-slot") }
  let!(:user) { create_user(email: "public-slot@example.com") }

  before do
    host! "localhost"
    assign_plan(company, slug: "pro")
    CompanyFeatureOverride.create!(company: company, feature_key: "roulette", mode: "allow", created_by: user)
    company.create_game_setting!(active_game: "slot", minimum_order_cents: 2_000, increment_cents: 2_000, plays_per_increment: 2)
    company.game_rewards.create!(
      name: "Frete gratis", symbol: "🚚", reward_type: "free_shipping", reward_value: 0,
      chance_weight: 10, coupon_valid_days: 7, color: "#facc15", is_active: true
    )
  end

  it "returns the active slot without using the game status as the HTTP status" do
    get "/api/v1/public/public-slot/games", as: :json

    expect(response).to have_http_status(:ok)
    expect(json).to include("success" => true, "active_game" => "slot", "game_status" => "active")
    expect(json.fetch("rewards").first).to include("name" => "Frete gratis", "symbol" => "🚚")
  end
end
