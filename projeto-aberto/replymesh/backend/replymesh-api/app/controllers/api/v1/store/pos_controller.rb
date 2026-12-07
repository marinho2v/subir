module Api
  module V1
    module Store
      class PosController < BaseController
        PosSaleValidationError = Class.new(StandardError)

        before_action -> { require_feature!("pos_counter") }
        before_action :authorize_pos_role!

        # POST /store/pos/sale
        # Cria, aceita, completa e registra no caixa em uma unica transacao.
        def sale
          session = CashSession.current_for(current_company.id)
          return render_error("Abra o caixa antes de iniciar vendas no PDV") unless session

          items_params = Array(params[:items])
          return render_error("Adicione ao menos um produto") if items_params.empty?

          order = nil
          prepared_items = prepare_pos_items(items_params)

          ActiveRecord::Base.transaction do
            order = build_order(session, prepared_items)
            create_order_items(order, prepared_items)
            order.reload
            advance_to_completed!(order)
            CashService.record_payment(order: order.reload, user: current_user)
            order.reload.update_column(:payment_status, "paid")
          end

          render_created(order: serialize_pos(order.reload))
        rescue ActiveRecord::RecordInvalid => e
          render_error(e.record.errors.full_messages.join(", "))
        rescue PosSaleValidationError => e
          render_error(e.message)
        rescue StandardError => e
          Rails.logger.error("PosController#sale error: #{e.class} #{e.message}")
          render_error("Erro ao registrar venda: #{e.message}")
        end

        private

        def authorize_pos_role!
          member = current_company_member
          return if member&.role.in?(%w[store_admin cashier])

          render json: { success: false, error: "Sem permissao para acessar o PDV" }, status: :forbidden
          false
        end

        def build_order(session, items)
          payment = params[:payment_method].to_s.presence_in(Order::PAYMENT_METHODS) || "money"
          needs_change = payment == "money" && params[:change_for_cents].to_i > 0

          subtotal  = items_subtotal(items)
          discount  = [params[:discount_cents].to_i, 0].max
          discount  = [(subtotal * params[:discount_percent].to_f / 100).round, subtotal].min if params[:discount_percent].present? && discount.zero?
          total     = [subtotal - discount, 0].max

          current_company.orders.create!(
            order_type:          "pos",
            status:              "pending",
            payment_method:      payment,
            payment_status:      "pending",
            delivery_status:     "pending",
            subtotal_cents:      subtotal,
            delivery_fee_cents:  0,
            discount_cents:      discount,
            total_cents:         total,
            needs_change:        needs_change,
            change_for_cents:    needs_change ? params[:change_for_cents].to_i : 0,
            customer_name:       params[:customer_name].presence || "Balcao",
            customer_phone:      params[:customer_phone].presence || "pos-#{Time.current.to_i}",
            customer_whatsapp:   "",
            notes:               params[:notes].presence,
            attendant:           current_user,
            legacy_source:       "pos"
          )
        end

        def prepare_pos_items(items_params)
          items_params.map do |item_params|
            product = current_company.products.active
                             .includes(product_option_groups: :product_option_items)
                             .find_by(id: item_params[:product_id])
            raise PosSaleValidationError, "Um produto do carrinho nao esta mais disponivel" unless product

            groups = product.product_option_groups.ordered.to_a
            selections = normalize_option_id_groups(item_params[:selected_option_ids])
            selected_by_group = {}
            selected_options = []
            additional_cents = 0

            selections.each do |selection|
              group = groups.find { |candidate| candidate.id == selection[:group_id] }
              raise PosSaleValidationError, "Opcao invalida para #{product.name}" unless group
              raise PosSaleValidationError, "Grupo de opcoes duplicado para #{product.name}" if selected_by_group.key?(group.id)
              raise PosSaleValidationError, "Opcao duplicada em #{group.name}" unless selection[:item_ids].uniq == selection[:item_ids]

              selected_items = group.product_option_items.select do |option|
                option.is_active != false && selection[:item_ids].include?(option.id)
              end
              unless selected_items.length == selection[:item_ids].length
                raise PosSaleValidationError, "Uma opcao de #{group.name} nao esta mais disponivel"
              end

              selected_by_group[group.id] = selected_items
              additional_cents += selected_items.sum { |option| option.additional_price_cents.to_i }
              if selected_items.any?
                selected_options << {
                  group_name: group.name,
                  options: selected_items.map(&:name)
                }
              end
            end

            groups.each do |group|
              count = selected_by_group.fetch(group.id, []).length
              minimum = group.required? ? [group.min_select.to_i, 1].max : group.min_select.to_i
              maximum = group.max_select.to_i
              maximum = 1 if maximum <= 0 && group.group_type == "single"

              if count < minimum
                raise PosSaleValidationError, "Escolha uma opcao em #{group.name} para #{product.name}"
              end
              if count > maximum || (group.group_type == "single" && count > 1)
                raise PosSaleValidationError, "#{group.name} permite no maximo #{maximum} opcoes"
              end
            end

            base_price = product.promotional_price_cents.presence || product.price_cents
            unit_price = base_price.to_i + additional_cents
            quantity = [item_params[:quantity].to_i, 1].max

            {
              product: product,
              quantity: quantity,
              unit_price_cents: unit_price,
              total_price_cents: unit_price * quantity,
              selected_options: selected_options,
              notes: item_params[:notes].presence
            }
          end
        end

        def normalize_option_id_groups(groups)
          Array(groups).map do |selection|
            selection = selection.to_unsafe_h if selection.respond_to?(:to_unsafe_h)
            raise PosSaleValidationError, "Formato de opcao invalido" unless selection.is_a?(Hash)

            selection = selection.with_indifferent_access
            {
              group_id: selection[:group_id].to_i,
              item_ids: Array(selection[:item_ids]).map(&:to_i)
            }
          end
        end

        def items_subtotal(items)
          items.sum { |item| item[:total_price_cents] }
        end

        def create_order_items(order, items)
          items.each do |item|
            product = item[:product]
            order.order_items.create!(
              company:          current_company,
              product:          product,
              product_name:     product.name,
              unit_price_cents: item[:unit_price_cents],
              quantity:         item[:quantity],
              total_price_cents: item[:total_price_cents],
              unit_cost_cents:  product.cost_price_cents.to_i,
              total_cost_cents: product.cost_price_cents.to_i * item[:quantity],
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
