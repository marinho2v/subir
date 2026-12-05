module Api
  module V1
    module Store
      class TableSessionsController < BaseController
        before_action -> { require_feature!("table_orders") }
        before_action :set_session, only: %i[show update]

        def index
          scope = company_scope(TableSession).includes(:dining_table, :opened_by, order: :order_items).recent
          scope = scope.open if params[:open] == "true"
          render_ok(table_sessions: scope.limit(page_limit).map { |s| serialize(s) })
        end

        def show
          render_ok(table_session: serialize(@session))
        end

        def create
          table = company_scope(DiningTable).find_by(id: params.dig(:table_session, :dining_table_id))
          return render_not_found("Mesa") unless table

          TableSessionCleanupService.call(company: current_company, dining_table: table)

          # QR Code e painel do atendente precisam compartilhar a mesma
          # comanda. Nunca abra uma segunda sessao enquanto houver uma aberta
          # para a mesa, pois isso separa o cliente do atendimento atual.
          session = company_scope(TableSession).where(dining_table: table, status: "open")
                                               .order(opened_at: :desc)
                                               .first
          if session
            updates = { attendant: current_user }
            notes = params.dig(:table_session, :notes).to_s.strip.presence
            phone = params.dig(:table_session, :customer_phone).to_s.gsub(/\D/, "").presence
            updates[:notes] = notes if notes.present? && session.notes.blank?
            updates[:customer_phone] = phone if phone.present?
            session.update!(updates) if updates.any?
            table.update!(status: "occupied") if table.status == "available"
            return render_created(table_session: serialize(session.reload))
          end

          session = company_scope(TableSession).build(
            dining_table: table,
            opened_by:    current_user,
            status:       "open",
            opened_at:    Time.current,
            company:      current_company,
            notes:        params.dig(:table_session, :notes),
            customer_phone: params.dig(:table_session, :customer_phone).to_s.gsub(/\D/, "").presence
          )

          if session.save
            render_created(table_session: serialize(session))
          else
            render_record_errors(session)
          end
        end

        def update
          calculated_items = calculate_items if params.key?(:items)
          attributes = session_params.to_h
          apply_calculated_totals!(attributes, calculated_items) if calculated_items
          normalize_paid_release!(attributes)

          if closing_request_with_payment? && CashSession.current_for(current_company.id).nil?
            return render_error("Abra o caixa antes de marcar a mesa como paga", status: :unprocessable_entity)
          end

          sync_session_order!(calculated_items, attributes) if calculated_items

          if @session.update(attributes)
            @session.dining_table.update!(status: table_status_for(@session.status)) if table_status_for(@session.status)
            finalize_session_payment! if closing_with_payment?
            render_ok(table_session: serialize(@session.reload))
          else
            render_record_errors(@session)
          end
        end

        private

        def set_session
          @session = company_scope(TableSession).find_by(id: params[:id])
          render_not_found("Sessão de mesa") unless @session
        end

        def session_params
          params.require(:table_session).permit(
            :status, :payment_method, :payment_status, :notes, :customer_phone,
            :subtotal_cents, :total_cents, :discount_cents, :service_fee_cents,
            :requested_close_at, :sent_to_kitchen_at, :paid_at, :closed_at
          )
        end

        def closing_with_payment?
          @session.status.in?(%w[paid closed]) &&
            @session.payment_status == "paid" &&
            @session.order.present?
        end

        # "Paga e libera" encerra o atendimento inteiro. Mantemos o status
        # canonico closed para que o QR Code abra uma nova sessao somente na
        # proxima visita, sem deixar a comanda anterior aberta.
        def normalize_paid_release!(attributes)
          return unless attributes["status"].to_s == "paid" && attributes["payment_status"].to_s == "paid"

          attributes["status"] = "closed"
          attributes["paid_at"] ||= Time.current
          attributes["closed_at"] ||= Time.current
        end

        # No fechamento da mesa o pedido recebe a forma de pagamento real,
        # o total com desconto/taxa de servico, e entra no caixa uma unica vez.
        def finalize_session_payment!
          orders = orders_for_session
          orders.each do |order|
            unless order.financial_recorded_at.present?
              order_updates = {
                payment_status: "paid",
                paid_at: Time.current
              }
              order_updates[:payment_method] = @session.payment_method if @session.payment_method.in?(Order::PAYMENT_METHODS)
              # O ajuste do total da sessao so pode ser aplicado quando existe
              # um unico pedido; em sessoes com varios pedidos, cada pedido
              # preserva seu valor original para nao duplicar a cobranca.
              if orders.one? && @session.discount_cents.present?
                order_updates[:discount_cents] = @session.discount_cents.to_i
                order_updates[:total_cents] = @session.total_cents.to_i if @session.total_cents.to_i.positive?
              end
              order.update!(order_updates)
            end

            advance_order_to_completed!(order)

            cash_result = CashService.record_payment(order: order.reload, user: current_user)
            Rails.logger.warn("Mesa #{@session.id}: caixa nao registrado para pedido #{order.id}: #{cash_result.error}") unless cash_result.success?
          end
          @session.update_columns(closed_by_id: current_user&.id) if @session.closed_by_id.blank?
        rescue StandardError => e
          Rails.logger.warn("Mesa #{@session.id}: erro ao finalizar pagamento: #{e.class} #{e.message}")
        end

        def orders_for_session
          current_company.orders.where(dining_table_id: @session.dining_table_id, order_type: "dine_in")
                       .where("created_at >= ?", @session.opened_at)
                       .where.not(status: "cancelled")
                       .order(:created_at)
        end

        # Avanca o pedido passo a passo ate completed (aceitar tambem baixa o estoque).
        def advance_order_to_completed!(order)
          %w[accepted ready completed].each do |step|
            break if order.status.in?(%w[completed cancelled])

            result = OrderStatusService.call(order: order, new_status: step, user: current_user)
            if result.success?
              order.reload
            elsif result.error.to_s.start_with?("Transicao invalida")
              next
            else
              Rails.logger.warn("Mesa #{@session.id}: pedido #{order.id} parou em #{order.status}: #{result.error}")
              break
            end
          end
        end

        def sync_session_order!(calculated_items, attributes)
          if @session.order.present?
            sync_order_items!(calculated_items, attributes)
          elsif calculated_items.any?
            create_order_for_session!(calculated_items, attributes)
          end
        end

        def closing_request_with_payment?
          params.dig(:table_session, :status).to_s.in?(%w[paid closed]) &&
            params.dig(:table_session, :payment_status).to_s == "paid" &&
            @session.order.present?
        end

        def create_order_for_session!(calculated_items, attributes)
          subtotal_cents = calculated_items.sum { |item| item[:total_price_cents] }
          discount_cents = attributes.fetch("discount_cents", @session.discount_cents).to_i
          service_fee_cents = attributes.fetch("service_fee_cents", @session.service_fee_cents).to_i
          total_cents = attributes.fetch("total_cents", [subtotal_cents + service_fee_cents - discount_cents, 0].max).to_i
          payment_method = attributes.fetch("payment_method", @session.payment_method.presence || "money")
          payment_status = attributes.fetch("payment_status", @session.payment_status.presence || "pending")
          notes = attributes.fetch("notes", @session.notes)
          customer = table_customer_for(notes)
          order = nil

          ActiveRecord::Base.transaction do
            order = current_company.orders.create!(
              dining_table: @session.dining_table,
              attendant: current_user,
              legacy_source: "table_waiter",
              order_type: "dine_in",
              status: "pending",
              payment_method: payment_method,
              payment_status: payment_status,
              delivery_status: "pending",
              customer: customer,
              customer_name: notes.presence || @session.dining_table.name.presence || "Mesa #{@session.dining_table.number}",
              customer_phone: customer&.phone || "mesa-#{@session.dining_table_id}",
              customer_whatsapp: customer&.whatsapp || "mesa-#{@session.dining_table_id}",
              subtotal_cents: subtotal_cents,
              delivery_fee_cents: 0,
              discount_cents: discount_cents,
              total_cents: total_cents,
              notes: notes
            )

            calculated_items.each do |item|
              order.order_items.create!(
                company: current_company,
                product: item[:product],
                product_name: item[:product_name],
                unit_price_cents: item[:unit_price_cents],
                quantity: item[:quantity],
                total_price_cents: item[:total_price_cents],
                selected_options: [],
                notes: item[:notes]
              )
            end

            @session.update!(
              order: order,
              attendant: current_user,
              subtotal_cents: subtotal_cents,
              discount_cents: discount_cents,
              service_fee_cents: service_fee_cents,
              total_cents: total_cents,
              payment_method: payment_method,
              payment_status: payment_status,
              notes: notes,
              customer_phone: customer&.phone || @session.customer_phone
            )
          end
        end

        # Mantem a mesma comanda entre painel web e Desktop. Os precos sempre
        # sao recalculados pelo catalogo da empresa, nunca pelo cliente.
        def sync_order_items!(calculated_items, attributes)
          order = @session.order
          subtotal_cents = calculated_items.sum { |item| item[:total_price_cents] }
          discount_cents = attributes.fetch("discount_cents", @session.discount_cents).to_i
          service_fee_cents = attributes.fetch("service_fee_cents", @session.service_fee_cents).to_i
          total_cents = attributes.fetch("total_cents", [subtotal_cents + service_fee_cents - discount_cents, 0].max).to_i

          ActiveRecord::Base.transaction do
            customer = table_customer_for(
              attributes.fetch("notes", @session.notes),
              phone: attributes.fetch("customer_phone", @session.customer_phone)
            )
            order.order_items.delete_all
            calculated_items.each do |item|
              order.order_items.create!(
                company: current_company,
                product: item[:product],
                product_name: item[:product_name],
                unit_price_cents: item[:unit_price_cents],
                quantity: item[:quantity],
                total_price_cents: item[:total_price_cents],
                selected_options: [],
                notes: item[:notes]
              )
            end

            order.update!(
              payment_method: attributes.fetch("payment_method", @session.payment_method.presence || order.payment_method),
              payment_status: attributes.fetch("payment_status", @session.payment_status.presence || order.payment_status),
              subtotal_cents: subtotal_cents,
              discount_cents: discount_cents,
              service_fee_cents: service_fee_cents,
              total_cents: total_cents,
              notes: attributes.fetch("notes", @session.notes)
            )
            order.update!(customer: customer, customer_name: customer.full_name, customer_phone: customer.phone, customer_whatsapp: customer.whatsapp) if customer
          end
        end

        def apply_calculated_totals!(attributes, calculated_items)
          subtotal_cents = calculated_items.sum { |item| item[:total_price_cents] }
          discount_cents = attributes.fetch("discount_cents", @session.discount_cents).to_i
          service_fee_cents = attributes.fetch("service_fee_cents", @session.service_fee_cents).to_i

          attributes["subtotal_cents"] = subtotal_cents
          attributes["total_cents"] = [subtotal_cents + service_fee_cents - discount_cents, 0].max
        end

        def calculate_items
          Array(params[:items]).map do |item_params|
            product = current_company.products.active.find_by(id: item_params[:product_id])
            raise ActiveRecord::RecordInvalid.new(OrderItem.new.tap { |item| item.errors.add(:product, "invalido") }) unless product

            quantity = [item_params[:quantity].to_i, 1].max
            unit_price_cents = product.promotional_price_cents.presence || product.price_cents

            {
              product: product,
              product_name: product.name,
              unit_price_cents: unit_price_cents.to_i,
              quantity: quantity,
              total_price_cents: unit_price_cents.to_i * quantity,
              notes: item_params[:notes]
            }
          end
        end

        def serialize(s)
          order = s.order
          {
            id: s.id,
            status: s.status,
            payment_method: s.payment_method,
            payment_status: s.payment_status,
            subtotal_cents: s.subtotal_cents,
            total_cents: s.total_cents,
            discount_cents: s.discount_cents,
            service_fee_cents: s.service_fee_cents,
            discount_amount: cents_to_brl(s.discount_cents),
            service_fee_amount: cents_to_brl(s.service_fee_cents),
            subtotal: cents_to_brl(s.subtotal_cents),
            total: cents_to_brl(s.total_cents),
            notes: s.notes,
            customer_phone: s.customer_phone,
            opened_at: s.opened_at,
            closed_at: s.closed_at,
            order_id: order&.id,
            table: s.dining_table&.slice("id", "name", "number"),
            dining_tables: s.dining_table&.slice("id", "name", "number"),
            profiles: s.opened_by&.as_json(only: %i[id name email global_role]).to_h.merge(
              full_name: s.opened_by&.name,
              role: s.opened_by&.global_role
            ),
            orders: order && {
              id: order.id,
              order_number: order.order_number,
              status: order.status,
              payment_method: order.payment_method,
              total: order.total_brl,
              total_cents: order.total_cents,
              notes: order.notes,
              order_items: order.order_items.map { |item|
                item.as_json(only: %i[id product_id product_name unit_price_cents quantity total_price_cents notes]).merge(
                  unit_price: item.unit_price_brl,
                  total_price: item.total_price_brl
                )
              }
            }
          }
        end

        def table_status_for(session_status)
          case session_status
          when "open" then "occupied"
          when "sent_to_kitchen" then "preparing"
          when "waiting_payment" then "waiting_payment"
          when "paid", "closed", "cancelled" then "available"
          end
        end

        def cents_to_brl(value)
          value.to_i / 100.0
        end

        def table_customer_for(name, phone: @session.customer_phone)
          TableCustomerService.upsert(
            company: current_company,
            full_name: name,
            phone: phone
          )
        end
      end
    end
  end
end
