module Api
  module V1
    module Store
      class CouponsController < BaseController
        before_action -> { require_feature!("coupons") }
        before_action :set_coupon, only: %i[show update destroy]

        def index
          scope = company_scope(Coupon)
          scope = scope.active    if params[:active] == "true"
          scope = scope.valid_now if params[:valid]  == "true"
          scope = scope.where(source: params[:source]) if %w[manual wheel game_slot].include?(params[:source])
          scope = scope.includes(:customer).order(created_at: :desc)
          render_ok(coupons: scope.map { |c| serialize(c) })
        end

        def show
          render_ok(coupon: serialize(@coupon))
        end

        def create
          coupon = company_scope(Coupon).build(coupon_params.merge(source: "manual", customer_id: nil))
          if coupon.save
            render_created(coupon: serialize(coupon))
          else
            render_record_errors(coupon)
          end
        end

        def update
          return render_error("Cupons de jogos nao podem ser editados", status: :unprocessable_entity) if game_coupon?(@coupon)

          if @coupon.update(coupon_params)
            render_ok(coupon: serialize(@coupon))
          else
            render_record_errors(@coupon)
          end
        end

        def destroy
          return render_error("Cupons de jogos nao podem ser desativados manualmente", status: :unprocessable_entity) if game_coupon?(@coupon)

          @coupon.update!(is_active: false)
          render_ok(message: "Cupom desativado")
        end

        private

        def set_coupon
          @coupon = company_scope(Coupon).find_by(id: params[:id])
          render_not_found("Cupom") unless @coupon
        end

        def coupon_params
          permitted = params.require(:coupon).permit(
            :code, :title, :description, :discount_type, :discount_value,
            :minimum_order_cents, :max_uses, :starts_at, :expires_at,
            :is_active, :is_single_use_per_customer, :buy_quantity, :offer_unit_price,
            offer_product_ids: []
          )

          normalize_coupon_dates!(permitted)

          permitted.tap do |permitted|
            if permitted[:discount_type].to_s == "buy_two_pay"
              metadata = @coupon&.metadata_json || {}
              incoming_price = permitted.delete(:offer_unit_price).to_s.tr(",", ".").to_d
              saved_price = metadata["offer_unit_price"].to_s.tr(",", ".").to_d
              offer_price = incoming_price.positive? ? incoming_price : saved_price
              permitted[:metadata_json] = metadata.merge(
                "buy_quantity" => permitted.delete(:buy_quantity).to_i.clamp(2, 99),
                "offer_unit_price" => offer_price.to_s("F")
              )
            end
          end.merge(company_id: current_company.id)
        end

        def normalize_coupon_dates!(permitted)
          %i[starts_at expires_at].each do |key|
            value = permitted[key].to_s.strip
            next if value.blank?
            next unless value.match?(/\A\d{4}-\d{2}-\d{2}\z/)

            date = Date.iso8601(value)
            permitted[key] = if key == :expires_at
                               date.in_time_zone.end_of_day
                             else
                               date.in_time_zone.beginning_of_day
                             end
          end
        rescue Date::Error
          raise ActionController::BadRequest, "Data de validade inválida"
        end

        def game_coupon?(coupon)
          %w[wheel game_slot].include?(coupon.source)
        end

        def serialize(c)
          c.as_json(
            only: %i[id code title discount_type discount_value minimum_order_cents
                     max_uses used_count starts_at expires_at is_active is_single_use_per_customer
                     source customer_id offer_product_ids]
          ).merge(
            offer_product_ids: Array(c.offer_product_ids).map(&:to_s),
            buy_quantity: c.metadata_json.to_h["buy_quantity"],
            offer_unit_price: c.metadata_json.to_h["offer_unit_price"],
            exhausted: c.exhausted?,
            customer_name: c.customer&.full_name,
            customer_phone: c.customer&.phone
          )
        end
      end
    end
  end
end
