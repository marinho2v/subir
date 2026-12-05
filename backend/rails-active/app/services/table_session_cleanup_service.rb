class TableSessionCleanupService
  def self.call(company:, dining_table:)
    new(company: company, dining_table: dining_table).call
  end

  def initialize(company:, dining_table:)
    @company = company
    @dining_table = dining_table
  end

  def call
    closed_count = 0

    TableSession.where(company: @company, dining_table: @dining_table, status: "open").find_each do |session|
      orders = @company.orders.where(dining_table: @dining_table, order_type: "dine_in")
                            .where("created_at >= ?", session.opened_at)
      next unless orders.exists?
      next if orders.where.not(status: %w[completed cancelled]).exists?

      session.update!(status: "closed", closed_at: session.closed_at || Time.current)
      closed_count += 1
    end

    open_session_exists = TableSession.where(company: @company, dining_table: @dining_table, status: "open").exists?
    if open_session_exists
      @dining_table.update!(status: "occupied") if @dining_table.status == "available"
    elsif closed_count.positive?
      @dining_table.update!(status: "available")
    end

    closed_count
  end
end
