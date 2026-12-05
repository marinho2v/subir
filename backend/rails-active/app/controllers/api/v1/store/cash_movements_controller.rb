module Api
  module V1
    module Store
      class CashMovementsController < BaseController
        before_action -> { require_feature!("cashier") }
        before_action :require_store_admin!, only: :destroy
        def index
          scope = company_scope(CashMovement)
                    .includes(order: [:dining_table, :customer])
                    .recent

          if params[:cash_session_id].present?
            scope = scope.where(cash_session_id: params[:cash_session_id])
          else
            current_session_id = CashSession.current_for(current_company.id)&.id
            scope = current_session_id ? scope.where(cash_session_id: current_session_id) : scope.none
          end
          scope = scope.where(movement_type: params[:type])               if params[:type].present?

          render_ok(
            cash_movements: scope.limit(page_limit).offset(page_offset).map { |m| serialize(m) },
            total: scope.count
          )
        end

        # POST /store/cash_movements — Movimentação manual (sangria, reforço, etc.)
        def create
          session = CashSession.current_for(current_company.id)
          return render_error("Nenhum caixa aberto") unless session

          result = CashService.add_movement(
            session:       session,
            movement_type: params.require(:movement_type),
            amount_cents:  params.require(:amount_cents).to_i,
            user:          current_user,
            notes:         params[:notes],
            affects_physical_cash: params[:affects_physical_cash],
            origin:        params[:origin]
          )

          if result.success?
            render_created(cash_movement: serialize(result.data))
          else
            render_error(result.error)
          end
        end

        def destroy
          movement = company_scope(CashMovement).find(params[:id])
          allowed_types = %w[employee_voucher expense_purchase expense_employee expense_ads expense_other]
          return render_error("Somente despesas e vales manuais podem ser excluidos", status: :unprocessable_entity) unless allowed_types.include?(movement.movement_type)
          return render_error("So e possivel corrigir movimentacoes do caixa aberto", status: :unprocessable_entity) unless movement.cash_session.status == "open"

          movement.destroy!
          render_ok(message: "Movimentacao excluida")
        rescue ActiveRecord::RecordNotFound
          render_not_found("Movimentacao")
        end

        private

        def serialize(m)
          m.as_json(only: %i[id cash_session_id movement_type amount_cents affects_physical_cash notes created_at
                             origin origin_table_name origin_waiter_name])
           .merge(
             operator: m.created_by&.slice("id", "name", "email"),
             amount_brl: m.amount_brl,
             orders: m.order ? {
               id:            m.order.id,
               order_number:  m.order.order_number,
               order_type:    m.order.order_type,
               customer_name: m.order.customer_name,
               payment_method: m.order.payment_method,
               total_brl:     m.order.total_brl
             } : nil
           )
        end

        def require_store_admin!
          return true if store_admin?

          render json: { success: false, error: "Apenas o administrador pode excluir movimentacoes" }, status: :forbidden
          false
        end
      end
    end
  end
end
