class GameManualGrantService
  MAX_PLAYS = 500

  Result = Struct.new(:customer, :game_type, :granted, :available, keyword_init: true)

  def self.call(company:, operator:, phone:, plays:, game_type: nil)
    new(company:, operator:, phone:, plays:, game_type:).call
  end

  def initialize(company:, operator:, phone:, plays:, game_type: nil)
    @company = company
    @operator = operator
    @phone = phone
    @plays = Integer(plays, exception: false).to_i
    @game_type = game_type.to_s.presence || GameCenterService.setting_for(company).active_game
  end

  def call
    raise ArgumentError, "Informe entre 1 e #{MAX_PLAYS} jogadas" unless @plays.between?(1, MAX_PLAYS)
    raise ArgumentError, "Ative a Roleta ou a Slot antes de adicionar jogadas" unless %w[wheel slot].include?(@game_type)

    customer = find_customer!
    @game_type == "slot" ? grant_slot(customer) : grant_wheel(customer)
    ReplymeshCacheService.invalidate_company(@company, groups: %i[replymesh_game_cache dashboard promotions])

    Result.new(
      customer: customer,
      game_type: @game_type,
      granted: @plays,
      available: available_for(customer)
    )
  end

  private

  def find_customer!
    customer = @company.customers.find { |record| PhoneNormalizer.equivalent?(record.phone, @phone) }
    raise ActiveRecord::RecordNotFound, "Cliente nao encontrado para este WhatsApp" unless customer

    customer
  end

  def grant_slot(customer)
    @company.game_sessions.create!(
      customer: customer,
      game_type: "slot",
      status: "active",
      credits_granted: @plays,
      credits_used: 0,
      expires_at: 30.days.from_now,
      metadata_json: audit_metadata
    )
  end

  def grant_wheel(customer)
    attributes = Array.new(@plays) do
      {
        company_id: @company.id,
        customer_id: customer.id,
        status: "available",
        source: "manual_admin",
        expires_at: 30.days.from_now,
        metadata_json: audit_metadata,
        created_at: Time.current,
        updated_at: Time.current
      }
    end
    WheelSpin.insert_all!(attributes)
  end

  def available_for(customer)
    if @game_type == "slot"
      @company.game_sessions.where(customer: customer, game_type: "slot").available.sum("credits_granted - credits_used")
    else
      @company.wheel_spins.where(customer: customer).available.count
    end
  end

  def audit_metadata
    { source: "store_admin", operator_user_id: @operator&.id }
  end
end
