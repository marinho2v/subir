module Api
  module V1
    module Public
      class GamesController < BaseController
        def show
          return unless require_public_feature!("roulette")

          render_ok(GameCenterService.new(company: current_company).public_summary)
        end

        def slot_profile
          return unless require_public_feature!("roulette")

          customer = customer_for(params[:phone])
          credits = customer ? current_company.game_sessions.where(customer: customer, game_type: "slot").available.sum("credits_granted - credits_used") : 0
          render_ok(found: customer.present?, credits: credits)
        end

        def slot_play
          return unless require_public_feature!("roulette")

          result = SlotMachineService.new(company: current_company).play(phone: params[:phone], request_key: params[:request_key])
          result.success? ? render_ok(result.payload.merge(message: result.message)) : render_error(result.message, status: :unprocessable_entity)
        end

        private

        def customer_for(phone)
          digits = phone.to_s.gsub(/\D/, "")
          variants = [digits, digits.sub(/\A55/, ""), "55#{digits.sub(/\A55/, "")}"].uniq
          current_company.customers.where("regexp_replace(coalesce(phone, ''), '\\D', '', 'g') IN (?) OR regexp_replace(coalesce(whatsapp, ''), '\\D', '', 'g') IN (?)", variants, variants).first
        end
      end
    end
  end
end
