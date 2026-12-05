class Employee < ApplicationRecord
  belongs_to :company
  has_many :payroll_entries, class_name: "EmployeePayrollEntry", dependent: :destroy

  validates :name, presence: true
  validates :salary_cents, numericality: { only_integer: true, greater_than_or_equal_to: 0 }

  scope :for_company, ->(company_id) { where(company_id: company_id) }
  scope :active, -> { where(active: true).order(:name) }
end
