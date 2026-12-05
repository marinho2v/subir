# frozen_string_literal: true

class SlotMachineService
  Result = Struct.new(:success, :payload, :message, keyword_init: true) do
    def success? = success
  end

  def initialize(company:)
    @company = company
  end

  def play(phone:, request_key:)
    return Result.new(success: false, payload: {}, message: "Identificador da jogada ausente") if request_key.blank?
    return Result.new(success: false, payload: {}, message: "Slot Machine nao esta ativo") unless setting.active_game == "slot"

    existing = company.game_spins.includes(:game_slot_result, :game_reward, :coupon).find_by(request_key: request_key)
    return Result.new(success: true, payload: serialize_existing(existing), message: "Jogada ja processada") if existing

    customer = find_customer(phone)
    return Result.new(success: false, payload: {}, message: "Cliente nao encontrado") unless customer

    session = company.game_sessions.where(customer: customer, game_type: "slot").available.order(:created_at).first
    return Result.new(success: false, payload: {}, message: "Nenhum credito disponivel") unless session

    reward = pick_reward
    symbols = result_symbols(reward)
    coupon = nil
    spin = nil

    ActiveRecord::Base.transaction do
      session.lock!
      raise ActiveRecord::Rollback if session.remaining_credits <= 0

      reward&.lock!
      coupon = create_coupon(customer, reward, request_key) if reward && reward.reward_type != "no_prize"
      reward&.increment!(:current_wins) if coupon
      session.increment!(:credits_used)
      session.update!(status: "exhausted") if session.remaining_credits.zero?

      spin = company.game_spins.create!(
        game_session: session,
        game_reward: reward,
        customer: customer,
        order: session.order,
        coupon: coupon,
        game_type: "slot",
        request_key: request_key,
        played_at: Time.current,
        result_json: { won: reward.present?, symbol: reward&.symbol }
      )
      spin.create_game_slot_result!(company: company, symbols: symbols, winning_symbol: reward&.symbol, won: reward.present?)
    end

    return Result.new(success: false, payload: {}, message: "Credito indisponivel") unless spin

    ReplymeshCacheService.invalidate_company(company, groups: %i[replymesh_game_cache dashboard promotions])
    Result.new(success: true, payload: serialize_existing(spin.reload), message: reward ? "Premio liberado" : "Nao foi desta vez")
  rescue ActiveRecord::RecordNotUnique
    existing = company.game_spins.includes(:game_slot_result, :game_reward, :coupon).find_by(request_key: request_key)
    Result.new(success: true, payload: serialize_existing(existing), message: "Jogada ja processada")
  end

  private

  attr_reader :company

  def setting
    @setting ||= GameCenterService.setting_for(company)
  end

  def pick_reward
    rewards = company.game_rewards.where(game_type: "slot").available.canonical_order.to_a
    roll = SecureRandom.random_number(100) + 1
    cumulative = 0
    rewards.each do |reward|
      cumulative += reward.chance_weight.to_i
      return reward if roll <= cumulative
    end
    nil
  end

  def result_symbols(reward)
    return [reward.symbol] * 3 if reward

    symbols = company.game_rewards.where(game_type: "slot", is_active: true).distinct.pluck(:symbol)
    symbols = GameReward::SYMBOLS if symbols.size < 3
    symbols.sample(3)
  end

  def create_coupon(customer, reward, request_key)
    company.coupons.create!(
      customer: customer,
      code: unique_code,
      title: "Premio do Slot - #{reward.name}",
      discount_type: reward.coupon_discount_type,
      discount_value: reward.reward_value,
      minimum_order_cents: reward.minimum_order_cents,
      max_uses: 1,
      starts_at: Time.current,
      expires_at: reward.coupon_valid_days.days.from_now,
      is_active: true,
      is_single_use_per_customer: true,
      source: "game_slot",
      metadata_json: { game_request_key: request_key, game_reward_id: reward.id }
    )
  end

  def unique_code
    loop do
      code = "SLOT#{SecureRandom.alphanumeric(8).upcase}"
      return code unless company.coupons.exists?(code: code)
    end
  end

  def find_customer(phone)
    digits = phone.to_s.gsub(/\D/, "")
    variants = [digits, digits.sub(/\A55/, ""), "55#{digits.sub(/\A55/, "")}"].uniq
    company.customers.where("regexp_replace(coalesce(phone, ''), '\\D', '', 'g') IN (?) OR regexp_replace(coalesce(whatsapp, ''), '\\D', '', 'g') IN (?)", variants, variants).first
  end

  def serialize_existing(spin)
    result = spin&.game_slot_result
    {
      spin_id: spin&.id,
      symbols: result&.symbols || [],
      won: result&.won || false,
      reward: spin&.game_reward && GameCenterService.new(company: company).serialize_reward(spin.game_reward),
      coupon: spin&.coupon&.as_json(only: %i[id code title discount_type discount_value expires_at]),
      remaining_credits: spin&.game_session&.remaining_credits.to_i
    }
  end
end
