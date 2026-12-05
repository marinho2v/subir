class CouponValidationService
  Result = Struct.new(:valid, :coupon, :discount_cents, :message, keyword_init: true) do
    def valid? = valid
  end

  def self.call(company:, code:, order_total_cents:, customer_phone: nil, customer: nil, delivery_fee_cents: 0, items: [])
    new(
      company: company,
      code: code,
      order_total_cents: order_total_cents,
      customer_phone: customer_phone,
      customer: customer,
      delivery_fee_cents: delivery_fee_cents,
      items: items
    ).call
  end

  def initialize(company:, code:, order_total_cents:, customer_phone: nil, customer: nil, delivery_fee_cents: 0, items: [])
    @company = company
    @code = code.to_s.strip.upcase
    @order_total_cents = order_total_cents.to_i
    @customer_phone = normalize_phone(customer_phone)
    @customer = customer
    @delivery_fee_cents = delivery_fee_cents.to_i
    @items = Array(items)
  end

  def call
    return invalid("Informe o cupom") if @code.blank?

    coupon = Coupon.for_company(@company.id).valid_now.find_by(code: @code)
    return invalid("Cupom nao encontrado") unless coupon
    return invalid("Cupom disponivel somente as quintas-feiras") unless coupon.available_on_weekday?
    return invalid("Cupom esgotado") if coupon.exhausted?
    return invalid("Pedido minimo de #{format_brl(coupon.minimum_order_cents)}") if @order_total_cents < coupon.minimum_order_cents.to_i
    return invalid("Brinde sem produto configurado") if coupon.discount_type == "free_item" && eligible_free_item_ids(coupon).empty?
    return invalid("Promocao sem produto configurado") if coupon.discount_type == "buy_two_pay" && eligible_free_item_ids(coupon).empty?
    return invalid("Nenhum produto elegivel para esta promocao") if coupon.discount_type == "buy_two_pay" && !buy_two_pay_has_eligible_bundle?(coupon)
    return invalid("Cupom vinculado a outro cliente") unless coupon_allowed_for_customer?(coupon)
    return invalid("Cupom ja utilizado por este cliente") if single_use_already_used?(coupon)

    Result.new(
      valid: true,
      coupon: coupon,
      discount_cents: calculate_discount_cents(coupon),
      message: "Cupom valido"
    )
  end

  private

  def invalid(message)
    Result.new(valid: false, coupon: nil, discount_cents: 0, message: message)
  end

  def coupon_allowed_for_customer?(coupon)
    return true unless coupon.customer_id.present?
    return coupon.customer_id == @customer.id if @customer
    return false if @customer_phone.blank?

    customer = @company.customers.find_by(id: coupon.customer_id)
    customer.present? && same_phone?(customer.phone, @customer_phone)
  end

  def single_use_already_used?(coupon)
    return false unless coupon.is_single_use_per_customer?

    scope = @company.orders.where(coupon_id: coupon.id).where.not(status: "cancelled")
    if @customer
      scope.where(customer_id: @customer.id).exists?
    elsif @customer_phone.present?
      scope.where(customer_phone: @customer_phone).exists?
    else
      false
    end
  end

  def calculate_discount_cents(coupon)
    case coupon.discount_type
    when "percentage"
      (@order_total_cents * coupon.discount_value.to_d / 100).round.to_i
    when "fixed"
      [(coupon.discount_value.to_d * 100).round.to_i, @order_total_cents].min
    when "free_shipping"
      @delivery_fee_cents
    when "buy_two_pay"
      calculate_buy_two_pay_discount_cents(coupon)
    else
      0
    end
  end

  def eligible_free_item_ids(coupon)
    ids = Array(coupon.offer_product_ids).filter_map { |id| Integer(id, exception: false) }
    @company.products.active.where(id: ids).pluck(:id)
  end

  def calculate_buy_two_pay_discount_cents(coupon)
    metadata = coupon.metadata_json.to_h
    buy_quantity = [metadata["buy_quantity"].to_i, 2].max
    offer_unit_price_cents = (metadata["offer_unit_price"].to_d * 100).round
    return 0 if offer_unit_price_cents <= 0

    eligible_ids = eligible_free_item_ids(coupon)
    product_ids = @items.flatten.filter_map do |raw_item|
      item = raw_item.respond_to?(:to_unsafe_h) ? raw_item.to_unsafe_h : raw_item.to_h
      Integer(item["product_id"] || item[:product_id], exception: false)
    end
    products = @company.products.where(id: product_ids).index_by(&:id)
    all_prices = @items.flatten.filter_map do |raw_item|
      item = raw_item.respond_to?(:to_unsafe_h) ? raw_item.to_unsafe_h : raw_item.to_h
      product_id = Integer(item["product_id"] || item[:product_id], exception: false)
      product = products[product_id]

      quantity = [(item["quantity"] || item[:quantity]).to_i, 0].max
      unit_price_cents = if item["unit_price_cents"].present? || item[:unit_price_cents].present?
                           (item["unit_price_cents"] || item[:unit_price_cents]).to_i
                         elsif item["unit_price"].present? || item[:unit_price].present?
                           ((item["unit_price"] || item[:unit_price]).to_d * 100).round
                         else
                           product.price_cents.to_i
                         end
      { eligible: eligible_ids.include?(product_id), prices: Array.new(quantity, unit_price_cents) }
    end
    total_quantity = all_prices.sum { |entry| entry[:prices].length }
    eligible_prices = all_prices.select { |entry| entry[:eligible] }.flat_map { |entry| entry[:prices] }.sort
    bundle_count = [eligible_prices.length, total_quantity / buy_quantity].min

    eligible_prices.first(bundle_count).sum { |price| [price - offer_unit_price_cents, 0].max }
  end

  def buy_two_pay_has_eligible_bundle?(coupon)
    metadata = coupon.metadata_json.to_h
    buy_quantity = [metadata["buy_quantity"].to_i, 2].max
    eligible_ids = eligible_free_item_ids(coupon)
    eligible_quantity = @items.flatten.sum do |raw_item|
      item = raw_item.respond_to?(:to_unsafe_h) ? raw_item.to_unsafe_h : raw_item.to_h
      product_id = Integer(item["product_id"] || item[:product_id], exception: false)
      eligible_ids.include?(product_id) ? [(item["quantity"] || item[:quantity]).to_i, 0].max : 0
    end
    total_quantity = @items.flatten.sum do |raw_item|
      item = raw_item.respond_to?(:to_unsafe_h) ? raw_item.to_unsafe_h : raw_item.to_h
      [(item["quantity"] || item[:quantity]).to_i, 0].max
    end
    eligible_quantity.positive? && total_quantity >= buy_quantity
  end

  def normalize_phone(value)
    value.to_s.gsub(/\D/, "")
  end

  def same_phone?(left, right)
    normalized_left = normalize_phone(left)
    normalized_right = normalize_phone(right)
    return false if normalized_left.blank? || normalized_right.blank?

    normalized_left == normalized_right ||
      normalized_left.last(11) == normalized_right.last(11) ||
      normalized_left.last(10) == normalized_right.last(10)
  end

  def format_brl(cents)
    "R$ #{format('%.2f', cents.to_i / 100.0).tr('.', ',')}"
  end
end
