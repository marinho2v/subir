module Api
  module V1
    module Store
      class ReviewsController < BaseController
        def index
          reviews = current_company.customer_reviews.includes(:order).recent
          reviews = reviews.where(status: params[:status]) if params[:status].present?
          render_ok(reviews: reviews.limit(200).map { |review| serialize_review(review) }, summary: {
            total: current_company.customer_reviews.count,
            average: current_company.customer_reviews.average(:rating)&.round(2),
            distribution: current_company.customer_reviews.group(:rating).count
          }, reviews_enabled: current_company.store_setting&.reviews_enabled == true)
        end
        def update
          review = current_company.customer_reviews.find(params[:id])
          review.update!(review_params)
          render_ok(review: serialize_review(review))
        end
        private
        def review_params
          params.require(:review).permit(:status, :comment)
        end
        def serialize_review(review)
          { id: review.id, order_id: review.order_id, order_number: review.order.order_number,
            rating: review.rating, comment: review.comment, customer_name: review.customer_name,
            status: review.status, created_at: review.created_at, published_at: review.published_at }
        end
      end
    end
  end
end
