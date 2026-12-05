# OrderStatusService
#
# Gerencia transicoes validas de status de pedidos e aciona efeitos colaterais
# operacionais como estoque e caixa.
class OrderStatusService
  ServiceError = Class.new(StandardError)

  VALID_TRANSITIONS = {
    "pending" => %w[accepted cancelled],
    "accepted" => %w[preparing cancelled],
    "preparing" => %w[ready cancelled],
    "ready" => %w[out_for_delivery completed cancelled],
    "out_for_delivery" => %w[completed cancelled],
    "completed" => [],
    "cancelled" => []
  }.freeze

  CANONICAL_SEQUENCE = %w[pending accepted preparing ready out_for_delivery completed].freeze

  TIMESTAMP_FIELDS = {
    "accepted" => :accepted_at,
    "preparing" => :preparing_at,
    "ready" => :ready_at,
    "out_for_delivery" => :out_for_delivery_at,
    "completed" => :completed_at,
    "cancelled" => :cancelled_at
  }.freeze

  Result = Struct.new(:success, :order, :error, :whatsapp, keyword_init: true) do
    def success? = success
  end

  def self.call(order:, new_status:, user: nil, notes: nil, skip_side_effects: false, allow_inactive_status: false)
    new(
      order: order,
      new_status: new_status,
      user: user,
      notes: notes,
      skip_side_effects: skip_side_effects,
      allow_inactive_status: allow_inactive_status
    ).call
  end

  def self.allowed_next_statuses(order:)
    new(order: order, new_status: order.status).allowed_next_statuses
  end

  def initialize(order:, new_status:, user: nil, notes: nil, skip_side_effects: false, allow_inactive_status: false)
    @order = order
    @new_status = normalize_status(new_status)
    @user = user
    @notes = notes
    @skip_side_effects = skip_side_effects
    @allow_inactive_status = allow_inactive_status
  end

  def call
    return Result.new(success: false, error: "Pedido nao encontrado") unless @order
    return Result.new(success: false, error: transition_error) unless valid_transition?

    ActiveRecord::Base.transaction do
      previous_status = @order.status

      attrs = { status: @new_status }
      attrs[TIMESTAMP_FIELDS[@new_status]] = Time.current if TIMESTAMP_FIELDS[@new_status]

      @order.update!(attrs)

      @order.order_status_logs.create!(
        company_id: @order.company_id,
        previous_status: previous_status,
        new_status: @new_status,
        changed_by: @user
      )

      after_transition
      # A mensagem de finalizacao precisa ser preparada depois da concessao
      # do giro, para que o renderer saiba se este pedido realmente gerou
      # jogadas. A concessao continua protegida por chave unica por pedido.
      prepare_whatsapp_update
    end

    Result.new(success: true, order: @order.reload, whatsapp: @whatsapp_result)
  rescue ServiceError => e
    Result.new(success: false, error: e.message)
  rescue ActiveRecord::RecordInvalid => e
    Result.new(success: false, error: e.record.errors.full_messages.join(", "))
  rescue StandardError => e
    Rails.logger.error("OrderStatusService error: #{e.class} #{e.message}")
    Result.new(success: false, error: "Erro interno ao atualizar status")
  end

  def allowed_next_statuses
    statuses = []
    next_status = dynamic_next_status
    statuses << next_status if next_status.present?
    statuses << "cancelled" if Array(VALID_TRANSITIONS[@order.status]).include?("cancelled")
    statuses.uniq
  end

  private

  def valid_transition?
    return false if @order.status.in?(%w[completed cancelled])
    return VALID_TRANSITIONS[@order.status]&.include?(@new_status) if @allow_inactive_status
    return VALID_TRANSITIONS[@order.status]&.include?(@new_status) if @new_status == "cancelled"

    dynamic_next_status == @new_status
  end

  def transition_error
    allowed = allowed_next_statuses.join(", ")
    allowed = "nenhuma" if allowed.blank?
    "Transicao invalida: #{@order.status} -> #{@new_status}. Permitidas: #{allowed}"
  end

  def dynamic_next_status
    active_sequence = active_status_sequence
    current_index = active_sequence.index(@order.status)
    return active_sequence[current_index + 1] if current_index

    canonical_index = CANONICAL_SEQUENCE.index(@order.status)
    return unless canonical_index

    active_sequence.find { |status| CANONICAL_SEQUENCE.index(status).to_i > canonical_index }
  end

  def active_status_sequence
    if @order.pos?
      return %w[pending accepted completed]
    end

    # O fluxo operacional do pedido nunca pode depender dos templates do
    # WhatsApp. Templates desativados apenas impedem o envio da mensagem; eles
    # nao removem etapas da cozinha/expedicao.
    # A loja de entrega opera em tres passos: aceite, saida e finalizacao.
    # Preparacao e pronto continuam disponiveis no KDS, mas nao bloqueiam o
    # fluxo do atendente quando esses passos nao fazem parte da operacao.
    statuses = %w[pending accepted]
    statuses << "out_for_delivery" if @order.delivery?
    statuses << "completed"
    statuses
  end

  def after_transition
    if @skip_side_effects
      if @new_status == "completed"
        # Finalizar um pedido sempre encerra o ciclo financeiro. O modo
        # skip_side_effects pode pular integrações auxiliares (por exemplo,
        # estoque/WhatsApp em uma ação operacional), mas não pode deixar uma
        # venda concluída fora do caixa. CashService é idempotente por
        # financial_recorded_at, então chamadas repetidas não duplicam a venda.
        unless @order.dine_in? || @order.pos?
          result = CashService.record_payment(order: @order, user: @user)
          raise ServiceError, result.error unless result.success?
        end

        grant_game_credits
      end
      return
    end

    case @new_status
    when "accepted"
      result = InventoryService.deduct_for_order(order: @order, user: @user)
      raise ServiceError, result.error unless result.success?
    when "completed"
      # Pedido de mesa entra no caixa apenas no fechamento da sessao.
      # Pedido PDV ja foi registrado no caixa no momento da venda.
      unless @order.dine_in? || @order.pos?
        result = CashService.record_payment(order: @order, user: @user)
        raise ServiceError, result.error unless result.success?
      end

      sync_delivery_status("delivered") if @order.delivery? && @order.motoboy.present?

      unless @order.pos?
        @order.customer&.increment_stats!(@order.total_cents)
        grant_game_credits
      end
    when "out_for_delivery"
      sync_delivery_status("on_the_way") if @order.delivery? && @order.motoboy.present?
    when "cancelled"
      if @order.payment_method == "pix" && @order.payment_status == "paid" && @order.financial_recorded_at.blank?
        result = MercadoPagoPaymentProcessor.refund_approved!(@order)
        raise ServiceError, result[:error] unless result[:success]
        @order.reload
      end

      if @order.financial_recorded_at.present?
        result = CashService.refund_payment(order: @order, user: @user)
        raise ServiceError, result.error unless result.success?
      end
      cancel_delivery_assignment
      return unless @order.inventory_deducted?

      result = InventoryService.restore_for_order(order: @order, user: @user)
      raise ServiceError, result.error unless result.success?
    end
  end

  def sync_delivery_status(status)
    result = DeliveryService.update_status(order: @order, new_delivery_status: status, motoboy: @order.motoboy)
    raise ServiceError, result.error unless result.success?
  end

  def grant_game_credits
    return if @order.pos?

    GameCenterService.grant_for_order(@order)
  rescue StandardError => e
    Rails.logger.error("Game credits grant failed for order #{@order.id}: #{e.class} #{e.message}")
  end

  def cancel_delivery_assignment
    return unless @order.delivery?
    return unless @order.delivery_status.in?(%w[assigned on_the_way delivered])

    result = DeliveryService.cancel(order: @order, user: @user, notes: @notes)
    raise ServiceError, result.error unless result.success?
  end

  def normalize_status(status)
    normalized = status.to_s
    return "cancelled" if normalized == "canceled"

    normalized
  end

  def prepare_whatsapp_update
    return if @order.pos?
    return if @order.dine_in? && @new_status != "completed"

    @whatsapp_result = WhatsappStatusDispatcher.call(order: @order, status: @new_status, user: @user)
  rescue StandardError => e
    Rails.logger.warn("WhatsApp status dispatch skipped: #{e.class} #{e.message}")
  end
end
