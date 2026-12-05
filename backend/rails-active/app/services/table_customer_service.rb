class TableCustomerService
  def self.upsert(company:, full_name:, phone:)
    new(company: company, full_name: full_name, phone: phone).call
  end

  def initialize(company:, full_name:, phone:)
    @company = company
    @full_name = full_name.to_s.strip
    @phone = phone.to_s.gsub(/\D/, "")
  end

  def call
    return unless @phone.length >= 10

    customer = @company.customers.find do |record|
      PhoneNormalizer.equivalent?(record.phone, @phone) ||
        PhoneNormalizer.equivalent?(record.whatsapp, @phone)
    end
    customer ||= Customer.new(company: @company, phone: @phone)

    customer.full_name = @full_name.presence || customer.full_name || "Cliente"
    customer.whatsapp = customer.whatsapp.presence || @phone
    customer.save!
    customer
  end
end
