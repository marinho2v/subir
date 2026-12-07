module Api
  module V1
    module Store
      class DashboardController < BaseController
        before_action -> { require_feature!("dashboard") }
        BUSINESS_TIME_ZONE = "America/Sao_Paulo".freeze

        # GET /api/v1/store/dashboard
        def show
          render_ok(
            ReplymeshCacheService.fetch(
              company: current_company,
              group: :dashboard,
              endpoint: :store_dashboard,
              expires_in: 30.seconds
            ) { dashboard_payload }
          )
        end

        private

        def dashboard_payload
          zone = ActiveSupport::TimeZone[BUSINESS_TIME_ZONE]
          local_today = Time.current.in_time_zone(zone).to_date
          today_range = local_day_range(local_today, zone)

          today_orders     = company_scope(Order).where(created_at: today_range)
          valid_today      = dashboard_revenue_scope(today_orders)
          today_revenue    = valid_today.sum(:total_cents)
          yesterday_revenue = company_scope(Order)
            .where(created_at: local_day_range(local_today.yesterday, zone))
            .then { |scope| dashboard_revenue_scope(scope) }
            .sum(:total_cents)
          revenue_change_percent = percentage_change(today_revenue, yesterday_revenue)
          today_count      = valid_today.count
          avg_ticket       = today_count > 0 ? today_revenue / today_count : 0

          new_customers    = new_customers_count(today_range)
          recurring        = company_scope(Customer).recurring.count

          status_counts    = today_orders.reorder(nil).group(:status).count
          total_orders     = company_scope(Order).count
          total_revenue    = dashboard_revenue_scope(company_scope(Order)).sum(:total_cents)
          used_coupons     = valid_today.where.not(coupon_id: nil).count

          low_stock      = company_scope(InventoryItem).active.low_stock.count
          out_of_stock   = company_scope(InventoryItem).active.where("current_quantity <= 0").count

          trend_data = build_trend_data(local_today, zone)

          {
            today_revenue_cents:  today_revenue,
            yesterday_revenue_cents: yesterday_revenue,
            today_revenue_change_percent: revenue_change_percent,
            today_orders:         today_count,
            average_ticket_cents: avg_ticket,
            new_customers_today:  new_customers,
            status_counts:        status_counts,
            total_orders:         total_orders,
            total_revenue_cents:  total_revenue,
            low_stock_items:      low_stock,
            out_of_stock_items:   out_of_stock,
            recurring_customers:  recurring,
            used_coupons:         used_coupons,
            trend_data:           trend_data,
            game_center:          game_center_summary
          }
        end

        def game_center_summary
          return {} unless FeatureGate.enabled?(current_company, "roulette")

          GameCenterService.new(company: current_company).summary.except(:slot_rewards, :setting)
        rescue StandardError => e
          Rails.logger.warn("[DashboardController] game center skipped company=#{current_company&.id}: #{e.class} #{e.message}")
          {}
        end

        def build_trend_data(local_today, zone)
          (6).downto(0).map do |days_ago|
            date = local_today - days_ago
            revenue = company_scope(Order)
              .where(created_at: local_day_range(date, zone))
              .then { |scope| dashboard_revenue_scope(scope) }
              .sum(:total_cents)

            { date: date.iso8601, revenue_cents: revenue }
          end
        end

        def dashboard_revenue_scope(scope)
          scope.where.not(status: "cancelled")
        end

        def new_customers_count(today_range)
          registered_today = company_scope(Customer).where(created_at: today_range).count
          return registered_today if registered_today.positive?

          company_scope(Order)
            .where(created_at: today_range)
            .where.not(status: "cancelled")
            .where.not(customer_id: nil)
            .where(
              "NOT EXISTS (
                SELECT 1
                FROM orders previous_orders
                WHERE previous_orders.company_id = orders.company_id
                  AND previous_orders.customer_id = orders.customer_id
                  AND previous_orders.created_at < ?
                  AND previous_orders.status <> ?
              )",
              today_range.begin,
              "cancelled"
            )
            .distinct
            .count(:customer_id)
        end

        def local_day_range(date, zone)
          starts_at = zone.local(date.year, date.month, date.day)
          ends_at = zone.local(date.next_day.year, date.next_day.month, date.next_day.day)
          starts_at.utc...ends_at.utc
        end

        def percentage_change(current_value, previous_value)
          return 0.0 if current_value.zero? && previous_value.zero?
          return 100.0 if previous_value.zero?

          (((current_value - previous_value).to_f / previous_value) * 100).round(1)
        end
      end
    end
  end
end
