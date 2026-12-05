module Api
  module V1
    module Store
      class GameRewardsController < BaseController
        before_action -> { require_feature!("roulette") }
        before_action :set_reward, only: %i[update destroy]

        def index
          render_ok(rewards: company_scope(GameReward).where(game_type: "slot").canonical_order.map { |reward| serialize(reward) })
        end

        def create
          reward = company_scope(GameReward).build(reward_params.merge(game_type: "slot"))
          reward.save!
          render_created(reward: serialize(reward))
        rescue ActiveRecord::RecordInvalid => e
          render_record_errors(e.record)
        end

        def update
          @reward.update!(reward_params)
          render_ok(reward: serialize(@reward))
        rescue ActiveRecord::RecordInvalid => e
          render_record_errors(e.record)
        end

        def destroy
          @reward.update!(is_active: false)
          render_ok(message: "Recompensa desativada")
        end

        private

        def set_reward
          @reward = company_scope(GameReward).where(game_type: "slot").find(params[:id])
        end

        def reward_params
          params.require(:game_reward).permit(:name, :symbol, :color, :reward_type, :reward_value, :chance_weight, :coupon_valid_days, :minimum_order_cents, :max_total_wins, :sort_order, :is_active)
        end

        def serialize(reward)
          GameCenterService.new(company: current_company).serialize_reward(reward)
        end
      end
    end
  end
end
