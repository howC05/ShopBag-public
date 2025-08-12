const reviewRepository = require('../repositories/reviewRepository');

class ReviewService {
    async getAllReviews() {
        const reviews = await reviewRepository.findAll();
        return { success: true, reviews };
    }

    async getReviewsByProductId(productId) {
        const reviews = await reviewRepository.findByProductId(productId);
        return { success: true, reviews };
    }

    async getReviewsByOrderId(orderId) {
        const reviews = await reviewRepository.findByOrderId(orderId);
        return { success: true, reviews };
    }

    async createReview(reviewData) {
        // Validate required fields
        const { productId, productName, userId, userName, rating, comment, orderId, itemIndex } = reviewData;
        
        if (!productId || !productName || !userId || !userName || !rating || !comment || !orderId || itemIndex === undefined) {
            throw new Error('All fields are required');
        }

        // Validate rating
        if (rating < 1 || rating > 5) {
            throw new Error('Rating must be between 1 and 5');
        }

        // Check if user has already reviewed this item in this order
        const existingReview = await reviewRepository.findByOrderAndItem(orderId, itemIndex);
        if (existingReview) {
            throw new Error('You have already reviewed this item in this order');
        }

        // Create new review
        const review = await reviewRepository.create({
            productId: parseInt(productId),
            productName,
            userId,
            userName,
            rating,
            comment,
            orderId,
            itemIndex
        });

        return { success: true, review };
    }

    async deleteReview(reviewId) {
        const deletedReview = await reviewRepository.deleteById(reviewId);
        if (!deletedReview) {
            throw new Error('Review not found');
        }
        return { success: true, message: 'Review deleted successfully' };
    }
}

module.exports = new ReviewService(); 