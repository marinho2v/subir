module Api
  module V1
    module Store
      class ExpensesController < BaseController
        before_action -> { require_feature!("cashier") }

        def index
          scope = company_scope(Expense).includes(:responsible, :created_by).order(expense_date: :desc, created_at: :desc)
          scope = scope.where("expense_date >= ?", Date.parse(params[:date_from])) if params[:date_from].present?
          scope = scope.where("expense_date <= ?", Date.parse(params[:date_to])) if params[:date_to].present?
          scope = scope.where(category: params[:category]) if params[:category].present?
          scope = scope.where(payment_method: params[:payment_method]) if params[:payment_method].present?
          render_ok(expenses: scope.limit(page_limit).offset(page_offset).map { |expense| serialize(expense) }, total_cents: scope.sum(:amount_cents))
        rescue Date::Error
          render_error("Período de despesa inválido")
        end

        def create
          attributes = expense_params
          amount_cents = attributes.delete(:amount_cents).to_i
          payment_method = attributes[:payment_method].to_s
          session = CashSession.current_for(current_company.id)

          expense = nil
          Expense.transaction do
            expense = company_scope(Expense).create!(attributes.merge(
              amount_cents: amount_cents,
              created_by: current_user,
              responsible_id: attributes[:responsible_id].presence || current_user.id,
              affects_physical_cash: payment_method == "money",
              cash_session: payment_method == "money" ? session : nil
            ))

            if payment_method == "money"
              raise ActiveRecord::RecordInvalid.new(expense), "Abra o caixa para registrar uma despesa paga com dinheiro da gaveta" unless session&.open?

              result = CashService.add_movement(
                session: session,
                movement_type: expense_movement_type(expense.category),
                amount_cents: amount_cents,
                user: current_user,
                notes: "Despesa ##{expense.id}: #{expense.description}#{expense.notes.present? ? " | #{expense.notes}" : ""}",
                affects_physical_cash: true,
                origin: "expense"
              )
              unless result.success?
                expense.errors.add(:base, result.error)
                raise ActiveRecord::RecordInvalid.new(expense)
              end
              expense.update!(cash_movement: result.data)
            end
          end

          render_created(expense: serialize(expense))
        rescue ActiveRecord::RecordInvalid => e
          render_error(e.message)
        end

        private

        def expense_params
          params.require(:expense).permit(:description, :category, :amount_cents, :expense_date, :payment_method, :responsible_id, :notes)
        end

        def expense_movement_type(category)
          %w[purchase employee ads other].include?(category.to_s) ? "expense_#{category}" : "expense_other"
        end

        def serialize(expense)
          expense.as_json(only: %i[id description category amount_cents expense_date payment_method affects_physical_cash notes created_at cash_session_id cash_movement_id]).merge(
            amount_brl: expense.amount_cents.to_f / 100,
            responsible: expense.responsible&.slice("id", "name", "email"),
            operator: expense.created_by&.slice("id", "name", "email")
          )
        end
      end
    end
  end
end
