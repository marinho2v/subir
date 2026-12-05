module Api
  module V1
    module Store
      class CashSessionsController < BaseController
        before_action -> { require_feature!("cashier") }
        before_action :set_session, only: %i[show close]

        # GET /store/cash_sessions
        def index
          sessions = company_scope(CashSession).recent.limit(page_limit)
          render_ok(cash_sessions: sessions.map { |s| serialize(s) })
        end

        # GET /store/cash_sessions/:id  (ou :id = "current")
        def show
          return render_ok(cash_session: nil) if params[:id] == "current" && @session.nil?

          render_ok(cash_session: serialize_full(@session))
        end

        # POST /store/cash_sessions — Abrir caixa
        def create
          result = CashService.open_session(
            company:              current_company,
            user:                 current_user,
            opening_amount_cents: params.dig(:cash_session, :opening_amount_cents).to_i,
            notes:                params.dig(:cash_session, :notes)
          )

          if result.success?
            render_created(cash_session: serialize_full(result.data))
          else
            render_error(result.error)
          end
        end

        # POST /store/cash_sessions/:id/close — Fechar caixa
        def close
          result = CashService.close_session(
            session:       @session,
            user:          current_user,
            counted_cents: params.require(:counted_cents).to_i,
            closing_notes: params[:notes]
          )

          if result.success?
            render_ok(cash_session: serialize_full(result.data))
          else
            render_error(result.error)
          end
        end

        private

        def set_session
          @session = if params[:id] == "current"
                       CashSession.current_for(current_company.id)
                     else
                       company_scope(CashSession).find_by(id: params[:id])
                     end
          render_not_found("Sessao de caixa") unless @session || params[:id] == "current"
        end

        def serialize(s)
          s.as_json(only: %i[id status opening_amount_cents closing_expected_cents
                             closing_counted_cents difference_cents opened_at closed_at])
           .merge(opening_brl: s.opening_amount_brl, movements_summary: build_summary(s))
        end

        def serialize_full(s)
          serialize(s).merge(
            opened_by:   s.opened_by&.slice("id", "name"),
            closed_by:   s.closed_by&.slice("id", "name"),
            movements_summary: build_summary(s)
          )
        end

        def build_summary(s)
          mvs = s.cash_movements
          session_end = s.closed_at || Time.current
          session_orders_by_time = company_scope(Order).where(created_at: s.opened_at..session_end)
          session_orders = session_orders_by_time.or(company_scope(Order).where(cash_session_id: s.id))
          deliveries = DeliveryHistory
                       .includes(:motoboy, :order)
                       .where(company_id: s.company_id, order_id: session_orders.select(:id))
                       .where.not(status: "cancelled")
          motoboy_breakdown = deliveries.group_by(&:motoboy_id).map do |motoboy_id, rows|
            {
              motoboy_id: motoboy_id,
              motoboy_name: rows.first.motoboy&.name,
              deliveries: rows.size,
              delivery_fees: cents_brl(rows.sum { |row| row.order&.delivery_fee_cents.to_i })
            }
          end.sort_by { |row| -row[:delivery_fees].to_f }
          pix_orders = company_scope(Order).where(payment_method: "pix")
          pix_received_pending = pix_orders.where(payment_status: "paid", financial_recorded_at: nil)
            .where.not(status: %w[completed cancelled])
          pix_refunded = pix_orders.where(payment_status: "refunded", financial_recorded_at: nil)
            .where.not(status: "completed")
          session_window = "COALESCE(payment_confirmed_at, updated_at) >= :opened_at OR cash_session_id = :session_id"
          session_params = { opened_at: s.opened_at, session_id: s.id }
          pix_received_pending = pix_received_pending.where(session_window, **session_params)
          pix_refunded = pix_refunded.where(session_window, **session_params)
          sales_types = %w[sale_cash sale_pix sale_card sale_ifood sale_99food sale_link sale_other revenue_other]
          {
            total_sales:           cents_brl(mvs.where(movement_type: sales_types).sum(:amount_cents)),
            total_cash_sales:      cents_brl(mvs.where(movement_type: "sale_cash").sum(:amount_cents)),
            total_cash_received:   cents_brl(mvs.where(movement_type: "sale_cash").sum(:amount_cents) + mvs.where(movement_type: "change_given").sum(:amount_cents)),
            total_pix_sales:       cents_brl(mvs.where(movement_type: "sale_pix").sum(:amount_cents)),
            total_pix_received_pending: cents_brl(pix_received_pending.sum(:total_cents)),
            total_pix_pending_count: pix_received_pending.count,
            total_pix_refunded: cents_brl(pix_refunded.sum(:total_cents)),
            total_pix_refunded_count: pix_refunded.count,
            total_card_sales:      cents_brl(mvs.where(movement_type: "sale_card").sum(:amount_cents)),
            total_ifood_sales:      cents_brl(mvs.where(movement_type: "sale_ifood").sum(:amount_cents)),
            total_99food_sales:     cents_brl(mvs.where(movement_type: "sale_99food").sum(:amount_cents)),
            total_link_sales:       cents_brl(mvs.where(movement_type: "sale_link").sum(:amount_cents)),
            total_other_sales:      cents_brl(mvs.where(movement_type: %w[sale_other revenue_other]).sum(:amount_cents)),
            total_employee_voucher: cents_brl(mvs.where(movement_type: "employee_voucher").sum(:amount_cents)),
            total_expenses:         cents_brl(mvs.where(movement_type: %w[expense_purchase expense_employee expense_ads expense_other]).sum(:amount_cents)),
            total_change_given:    cents_brl(mvs.where(movement_type: "change_given").sum(:amount_cents)),
            total_sangria:         cents_brl(mvs.where(movement_type: "sangria").sum(:amount_cents)),
            total_withdrawal:      cents_brl(mvs.where(movement_type: "withdrawal").sum(:amount_cents)),
            total_reinforcement:   cents_brl(mvs.where(movement_type: "reinforcement").sum(:amount_cents)),
            total_adjustment:      cents_brl(mvs.where(movement_type: "adjustment").sum(:amount_cents)),
            total_delivery_count:  deliveries.size,
            total_delivery_fees:   cents_brl(deliveries.sum { |row| row.order&.delivery_fee_cents.to_i }),
            total_motoboy_payable: cents_brl(deliveries.sum { |row| row.order&.delivery_fee_cents.to_i }),
            motoboy_breakdown:     motoboy_breakdown,
            expected_cash_balance: cents_brl(CashService.calculate_expected_balance(s)),
            movements_count:       mvs.count
          }
        end

        def cents_brl(cents)
          cents.to_f / 100
        end
      end
    end
  end
end
