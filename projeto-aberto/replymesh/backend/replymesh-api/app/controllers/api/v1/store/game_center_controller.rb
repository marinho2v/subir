module Api
  module V1
    module Store
      class GameCenterController < BaseController
        before_action -> { require_feature!("roulette") }

        def show
          render_ok(GameCenterService.new(company: current_company).summary)
        end

        def update
          service = GameCenterService.new(company: current_company)
          setting = service.update_setting!(setting_params)
          render_ok(setting: setting)
        rescue ActiveRecord::RecordInvalid => e
          render_error(e.record.errors.full_messages.to_sentence, status: :unprocessable_entity)
        end

        def activate
          setting = GameCenterService.new(company: current_company).activate!(params[:game])
          render_ok(setting: setting)
        rescue ArgumentError => e
          render_error(e.message, status: :unprocessable_entity)
        end

        def grant_plays
          result = GameManualGrantService.call(
            company: current_company,
            operator: current_user,
            phone: params[:phone],
            plays: params[:plays],
            game_type: params[:game_type]
          )
          render_ok(
            customer: { id: result.customer.id, full_name: result.customer.full_name, phone: result.customer.phone },
            game_type: result.game_type,
            granted: result.granted,
            available: result.available
          )
        rescue ArgumentError, ActiveRecord::RecordNotFound => e
          render_error(e.message, status: :unprocessable_entity)
        end

        private

        def setting_params
          params.require(:game_setting).permit(:minimum_order_cents, :increment_cents, :plays_per_increment, :count_shipping, visual_settings: {})
        end
      end
    end
  end
end
