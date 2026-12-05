module Api
  module V1
    module Store
      class EmployeesController < BaseController
        before_action -> { require_feature!("cashier") }
        before_action :set_employee, only: %i[update destroy entries]

        def index
          employees = company_scope(Employee).includes(:payroll_entries).order(:name)
          render_ok(employees: employees.map { |employee| serialize(employee) })
        end

        def create
          employee = company_scope(Employee).new(employee_params)
          employee.save!
          render_created(employee: serialize(employee))
        rescue ActiveRecord::RecordInvalid => e
          render_record_errors(e.record)
        end

        def update
          @employee.update!(employee_params)
          render_ok(employee: serialize(@employee))
        rescue ActiveRecord::RecordInvalid => e
          render_record_errors(e.record)
        end

        def destroy
          return unless require_store_admin!

          @employee.destroy!
          render_ok(deleted: true, employee_id: params[:id])
        end

        def entries
          entry = @employee.payroll_entries.new(entry_params.merge(company_id: current_company.id, created_by: current_user))
          entry.save!
          session = CashSession.current_for(current_company.id)
          if entry.direction == "debit" && session
            CashService.add_movement(session: session, movement_type: "employee_voucher", amount_cents: entry.amount_cents,
                                     user: current_user, notes: "#{entry.entry_type.humanize}: #{@employee.name} - #{entry.description}".strip)
          end
          render_created(entry: serialize_entry(entry))
        rescue ActiveRecord::RecordInvalid => e
          render_record_errors(e.record)
        end

        private

        def set_employee
          @employee = company_scope(Employee).find_by(id: params[:id])
          render_not_found("Funcionario") unless @employee
        end

        def require_store_admin!
          return true if store_admin?

          render json: { success: false, error: "Apenas o administrador pode excluir funcionarios" }, status: :forbidden
          false
        end

        def employee_params
          permitted = params.require(:employee).permit(:name, :phone, :role, :salary, :active, :notes)
          permitted[:salary_cents] = (BigDecimal(permitted.delete(:salary).to_s) * 100).round if permitted.key?(:salary)
          permitted
        end

        def entry_params
          permitted = params.require(:entry).permit(:type, :direction, :amount, :entry_date, :description)
          permitted[:entry_type] = permitted.delete(:type).presence || "adjustment"
          permitted[:amount_cents] = (BigDecimal(permitted.delete(:amount).to_s) * 100).round
          permitted[:entry_date] ||= Date.current
          permitted
        end

        def serialize(employee)
          entries = employee.payroll_entries
          debits = entries.select { |entry| entry.direction == "debit" }.sum(&:amount_cents)
          credits = entries.select { |entry| entry.direction == "credit" }.sum(&:amount_cents)
          { id: employee.id, name: employee.name, phone: employee.phone, role: employee.role,
            salary: employee.salary_cents.to_f / 100, active: employee.active, notes: employee.notes,
            total_debits: debits.to_f / 100, total_credits: credits.to_f / 100,
            balance_due: (employee.salary_cents - debits + credits).to_f / 100,
            entries: entries.recent.limit(30).map { |entry| serialize_entry(entry) } }
        end

        def serialize_entry(entry)
          { id: entry.id, employee_id: entry.employee_id, type: entry.entry_type, direction: entry.direction,
            amount: entry.amount_cents.to_f / 100, entry_date: entry.entry_date, description: entry.description }
        end
      end
    end
  end
end
