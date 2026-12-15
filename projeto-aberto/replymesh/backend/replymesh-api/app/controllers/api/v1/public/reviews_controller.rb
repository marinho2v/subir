module Api
  module V1
    module Public
      class ReviewsController < BaseController
        before_action :ensure_reviews_enabled!
        def index
          reviews = current_company.customer_reviews.approved.recent.limit(50)
          render_ok(reviews: reviews.map { |review| serialize_review(review) }, summary: {
            total: current_company.customer_reviews.approved.count,
            average: current_company.customer_reviews.approved.average(:rating)&.round(2)
          })
        end
        def create
          order = current_company.orders.find_by!(public_token: params[:id])
          return render_error("Pedido cancelado nao pode ser avaliado", status: :unprocessable_entity) if order.cancelled?
          return render_error("O pedido ainda nao pode ser avaliado", status: :unprocessable_entity) unless order.completed? || order.delivery_status == "delivered"
          return render_error("Este pedido ja foi avaliado", status: :unprocessable_entity) if order.customer_review.present?
          phone = normalize_phone(params.dig(:review, :phone))
          expected_phone = normalize_phone(order.customer_phone)
          return render_error("Telefone nao confere com o pedido", status: :forbidden) if phone.present? && expected_phone.present? && phone != expected_phone
          review = order.build_customer_review(company: current_company, rating: params.dig(:review, :rating), comment: params.dig(:review, :comment), status: "approved")
          review.save!
          render_ok({ review: serialize_review(review) }, status: :created)
        rescue ActiveRecord::RecordNotFound
          render_not_found("Pedido nao encontrado")
        rescue ActiveRecord::RecordInvalid => e
          render_error(e.record.errors.full_messages.join(", "))
        end
        private
        def ensure_reviews_enabled!
          return if current_company.store_setting&.reviews_enabled == true
          render_error("Avaliacoes desativadas para esta loja", status: :not_found)
        end
        def serialize_review(review)
          { id: review.id, rating: review.rating, comment: review.comment, customer_name: review.customer_name, created_at: review.created_at }
        end

        def normalize_phone(value)
          digits = value.to_s.gsub(/\D/, "")
          digits = digits.sub(/\A55/, "") if digits.start_with?("55")
          digits
        end
      end
    end
  end
end
