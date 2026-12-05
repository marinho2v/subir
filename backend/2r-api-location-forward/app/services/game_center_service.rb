# frozen_string_literal: true

class GameCenterService
  CACHE_GROUP = :replymesh_game_cache
  CACHE_TTL = 5.minutes

  class << self
    def setting_for(company)
      company.game_setting || company.create_game_setting!
    end

    def grant_for_order(order)
      new(company: order.company).grant_for_order(order)
    end
  end

  def initialize(company:)
    @company = company
  end

  def summary
    ReplymeshCacheService.fetch(company: company, group: CACHE_GROUP, endpoint: :summary, expires_in: CACHE_TTL) do
      wheel = WheelService.new(company: company).admin_summary
      slot_spins = company.game_spins.where(game_type: "slot")
      coupon_spins = slot_spins.where.not(coupon_id: nil)
      players = (company.wheel_spins.distinct.pluck(:customer_id) + slot_spins.distinct.pluck(:customer_id)).compact.uniq.size
      generated = wheel[:generated_coupons].to_i + coupon_spins.count
      used = wheel[:used_coupons].to_i + coupon_spins.joins(:coupon).where("coupons.used_count > 0").count
      available_plays = company.game_sessions.available.sum("credits_granted - credits_used")
      best_reward = company.game_rewards.where(game_type: "slot").order(current_wins: :desc, id: :asc).pick(:name)

      {
        active_game: setting.active_game,
        status: setting.active_game == "none" ? "inactive" : "active",
        players: players,
        generated_coupons: generated,
        used_coupons: used,
        total_spins: wheel[:total_spins].to_i + slot_spins.count,
        wheel_spins: wheel[:total_spins].to_i,
        slot_plays: slot_spins.count,
        conversion_rate: generated.positive? ? ((used.to_f / generated) * 100).round(1) : 0,
        available_plays: available_plays,
        best_reward: best_reward,
        setting: serialize_setting,
        slot_rewards: company.game_rewards.where(game_type: "slot").canonical_order.map { |reward| serialize_reward(reward) }
      }
    end
  end

  def public_summary
    ReplymeshCacheService.fetch(company: company, group: CACHE_GROUP, endpoint: :public_summary, expires_in: CACHE_TTL) do
      {
        active_game: setting.active_game,
        game_status: setting.active_game == "none" ? "inactive" : "active",
        setting: serialize_setting,
        rewards: setting.active_game == "slot" ? company.game_rewards.where(game_type: "slot", is_active: true).canonical_order.map { |reward| serialize_reward(reward) } : []
      }
    end
  end

  def update_setting!(attributes)
    safe = attributes.to_h.symbolize_keys.slice(:minimum_order_cents, :increment_cents, :plays_per_increment, :count_shipping, :visual_settings)
    setting.update!(safe)
    invalidate
    serialize_setting
  end

  def activate!(game)
    raise ArgumentError, "Jogo invalido" unless GameSetting::GAMES.include?(game.to_s)

    setting.with_lock { setting.update!(active_game: game.to_s) }
    invalidate
    serialize_setting
  end

  def grant_for_order(order)
    return { created: 0, eligible_plays: 0 } unless order.completed? && order.customer

    credits = setting.credits_for(order)
    return { created: 0, eligible_plays: 0 } if credits.zero? || setting.active_game == "none"

    if setting.active_game == "wheel"
      payload = WheelService.new(company: company).grant_for_order(order, eligible_spins: credits).payload
      invalidate
      payload
    else
      session = company.game_sessions.find_or_initialize_by(order: order, game_type: "slot")
      created = session.new_record? ? credits : 0
      session.assign_attributes(customer: order.customer, status: "active", credits_granted: credits, expires_at: 30.days.from_now)
      session.save!
      invalidate
      { created: created, eligible_plays: credits }
    end
  end

  def serialize_setting
    {
      active_game: setting.active_game,
      minimum_order_cents: setting.minimum_order_cents,
      increment_cents: setting.increment_cents,
      plays_per_increment: setting.plays_per_increment,
      count_shipping: setting.count_shipping,
      visual_settings: setting.visual_settings
    }
  end

  def serialize_reward(reward)
    reward.as_json(only: %i[id name symbol color reward_type reward_value chance_weight coupon_valid_days minimum_order_cents max_total_wins current_wins sort_order is_active])
  end

  private

  attr_reader :company

  def setting
    @setting ||= self.class.setting_for(company)
  end

  def invalidate
    ReplymeshCacheService.invalidate_company(company, groups: %i[replymesh_game_cache promotions dashboard])
  end
end
