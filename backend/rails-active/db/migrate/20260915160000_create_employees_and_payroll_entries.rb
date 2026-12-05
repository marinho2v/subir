class CreateEmployeesAndPayrollEntries < ActiveRecord::Migration[8.1]
  def change
    create_table :employees do |t|
      t.references :company, null: false, foreign_key: true
      t.string :name, null: false
      t.string :phone
      t.string :role
      t.integer :salary_cents, null: false, default: 0
      t.boolean :active, null: false, default: true
      t.text :notes
      t.timestamps
    end

    create_table :employee_payroll_entries do |t|
      t.references :company, null: false, foreign_key: true
      t.references :employee, null: false, foreign_key: true
      t.string :entry_type, null: false
      t.string :direction, null: false, default: "debit"
      t.integer :amount_cents, null: false
      t.date :entry_date, null: false
      t.text :description
      t.references :created_by, foreign_key: { to_table: :users }
      t.timestamps
    end

    add_index :employee_payroll_entries, [:company_id, :employee_id, :entry_date], name: "idx_employee_payroll_entries_period"
  end
end
