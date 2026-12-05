module Api
  module V1
    module Store
      class PosController < BaseController
        before_action -> { require_feature!("pos_counter") }
        before_action :authorize_pos_role!

        # POST /store/pos/sale
        # Cria, aceita, completa e registra no caixa em uma unica transacao.
        def sale
          session = CashSession.current_for(current_company.id)
          return render_error("Abra o caixa antes de iniciar vendas no PDV") unless session

          items_params = Array(params[:items])
          return render_error("Adicione ao menos um produto") if items_params.empty?

          calculated_items = calculate_items(items_params)

          order = nil

          ActiveRecord::Base.transaction do
            order = build_order(session)
            create_order_items(order, calculated_items)
            order.reload
            advance_to_completed!(order)
            CashService.record_payment(order: order.reload, user: current_user)
            order.reload.update_column(:payment_status, "paid")
          end

          render_created(order: serialize_pos(order.reload))
        rescue ActiveRecord::RecordInvalid => e
          render_error(e.record.errors.full_messages.join(", "))
        rescue StandardError => e
          Rails.logger.error("PosController#sale error: #{e.class} #{e.message}")
          render_error("Erro ao registrar venda: #{e.message}")
        end

        private

        def authorize_pos_role!
          member = current_company_member
          return if member&.role.in?(%w[store_admin cashier employee])

          render json: { success: false, error: "Sem permissao para acessar o PDV" }, status: :forbidden
          false
        end

        def build_order(session)
          payment = params[:payment_method].to_s.presence_in(Order::PAYMENT_METHODS) || "money"
          needs_change = payment == "money" && params[:change_for_cents].to_i > 0

          subtotal  = items_subtotal
          discount  = [params[:discount_cents].to_i, 0].max
          discount  = [(subtotal * params[:discount_percent].to_f / 100).round, subtotal].min if params[:discount_percent].present? && discount.zero?
          delivery_fee = params[:order_type].to_s == "delivery" ? [params[:delivery_fee_cents].to_i, 0].max : 0
          total     = [subtotal + delivery_fee - discount, 0].max
          order_type = params[:order_type].to_s.presence_in(%w[pos delivery]) || "pos"

          current_company.orders.create!(
            order_type:          order_type,
            status:              "pending",
            payment_method:      payment,
            payment_status:      "pending",
            delivery_status:     "pending",
            subtotal_cents:      subtotal,
            delivery_fee_cents:  delivery_fee,
            discount_cents:      discount,
            total_cents:         total,
            needs_change:        needs_change,
            change_for_cents:    needs_change ? params[:change_for_cents].to_i : 0,
            customer_name:       params[:customer_name].presence || "Balcao",
            customer_phone:      params[:customer_phone].presence || "pos-#{Time.current.to_i}",
            customer_whatsapp:   "",
            notes:               params[:notes].presence,
            zip_code:            params[:zip_code].presence,
            street:              params[:street].presence,
            number:              params[:number].presence,
            complement:          params[:complement].presence,
            neighborhood:         params[:neighborhood].presence,
            city:                params[:city].presence,
            state:               params[:state].presence,
            reference:           params[:reference].presence,
            attendant:           current_user,
            legacy_source:       "pos"
          )
        end

        def items_subtotal
          @calculated_items.sum do |item|
            item[:quantity].to_i * item[:unit_price_cents].to_i
          end
        end

        def calculate_items(items_params)
          @calculated_items = items_params.filter_map do |item|
            product = current_company.products.active.includes(product_option_groups: :product_option_items).find_by(id: item[:product_id])
            next unless product

            selected_options = normalize_selected_options(item[:selected_options])
            validate_selected_options!(product, selected_options)
            base_price = product.promotional_price_cents.presence || product.price_cents
            {
              product: product,
              quantity: [item[:quantity].to_i, 1].max,
              unit_price_cents: base_price.to_i + calculate_additional_cents(product, selected_options),
              selected_options: selected_options,
              notes: item[:notes].presence
            }
          end
          return @calculated_items if @calculated_items.any?

          raise ActiveRecord::RecordInvalid.new(Order.new.tap { |o| o.errors.add(:base, "Nenhum produto valido") })
        end

        def normalize_selected_options(selected_options)
          Array(selected_options).map do |group|
            {
              group_name: group[:group_name] || group["group_name"] || group[:name] || group["name"],
              options: Array(group[:options] || group["options"]).map { |option| option.is_a?(Hash) ? (option[:name] || option["name"]) : option }.compact
            }
          end.select { |group| group[:group_name].present? && group[:options].any? }
        end

        def calculate_additional_cents(product, selected_options)
          selected_options.sum do |group|
            option_group = product.product_option_groups.find { |candidate| candidate.name == group[:group_name] }
            next 0 unless option_group

            group[:options].sum do |option_name|
              option_group.product_option_items.active.find { |item| item.name == option_name }&.additional_price_cents.to_i
            end
          end
        end

        def validate_selected_options!(product, selected_options)
          groups = product.product_option_groups.to_a
          selected_by_group = selected_options.index_by { |group| group[:group_name].to_s }

          groups.each do |group|
            selected = Array(selected_by_group[group.name.to_s]&.dig(:options))
            available = group.product_option_items.active.to_a
            available_names = available.map(&:name)

            if selected.any? { |name| !available_names.include?(name) }
              raise StandardError, "Opcao invalida para #{group.name}"
            end

            minimum = group.required ? [group.min_select.to_i, 1].max : group.min_select.to_i
            maximum = group.max_select.to_i.positive? ? group.max_select.to_i : (group.group_type == "single" ? 1 : nil)

            if selected.length < minimum
              raise StandardError, "Selecione ao menos #{minimum} opcao(oes) em #{group.name}"
            end

            if maximum && selected.length > maximum
              raise StandardError, "Selecione no maximo #{maximum} opcao(oes) em #{group.name}"
            end
          end
        end

        def create_order_items(order, calculated_items)
          calculated_items.each do |item|
            product = item[:product]
            qty = item[:quantity]
            price = item[:unit_price_cents]

            order.order_items.create!(
              company:          current_company,
              product:          product,
              product_name:     product.name,
              unit_price_cents: price,
              quantity:         qty,
              total_price_cents: price * qty,
              unit_cost_cents:  product.cost_price_cents.to_i,
              total_cost_cents: product.cost_price_cents.to_i * qty,
              selected_options: item[:selected_options],
              notes:            item[:notes]
            )
          end
        end

        def advance_to_completed!(order)
          %w[accepted completed].each do |step|
            break if order.status.in?(%w[completed cancelled])

            result = OrderStatusService.call(order: order, new_status: step, user: current_user)
            if result.success?
              order.reload
            elsif result.error.to_s.start_with?("Transicao invalida")
              next
            else
              raise StandardError, result.error
            end
          end
        end

        def serialize_pos(order)
          order.as_json(
            only: %i[id order_number status order_type payment_method total_cents discount_cents
                     subtotal_cents change_for_cents needs_change customer_name notes
                     financial_recorded_at created_at]
          ).merge(
            total_brl:     order.total_brl,
            subtotal_brl:  order.subtotal_brl,
            discount_brl:  order.discount_cents.to_f / 100,
            change_brl:    [order.change_for_cents.to_i - order.total_cents.to_i, 0].max.to_f / 100,
            customer_phone: order.customer_phone,
            delivery_fee_cents: order.delivery_fee_cents,
            address: {
              street: order.street,
              number: order.number,
              complement: order.complement,
              neighborhood: order.neighborhood,
              reference: order.reference
            },
            store_name:    current_company.store_setting&.store_name.presence || current_company.name,
            attendant:     current_user&.name,
            items:         order.order_items.map do |item|
              {
                product_name:     item.product_name,
                quantity:         item.quantity,
                unit_price_cents: item.unit_price_cents,
                unit_price_brl:   item.unit_price_brl,
                total_price_brl:  item.total_price_brl,
                selected_options: item.selected_options,
                notes:            item.notes
              }
            end
          )
        end
      end
    end
  end
end
