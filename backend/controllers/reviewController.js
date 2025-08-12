const reviewService = require('../services/reviewService');

class ReviewController {
    async getAllReviews(req, res) {
        try {
            const result = await reviewService.getAllReviews();
            res.json(result);
        } catch (error) {
            console.error("Error fetching reviews:", error);
            res.status(500).json({ success: false, error: error.message });
        }
    }

    async getReviewsByProductId(req, res) {
        try {
            const result = await reviewService.getReviewsByProductId(req.params.productId);
            res.json(result);
        } catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    }

    async getReviewsByOrderId(req, res) {
        try {
            const result = await reviewService.getReviewsByOrderId(req.params.orderId);
            res.json(result);
        } catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    }

    async createReview(req, res) {
        try {
            const result = await reviewService.createReview(req.body);
            res.json(result);
        } catch (error) {
            if (error.code === 11000) {
                return res.status(400).json({
                    success: false,
                    error: 'You have already reviewed this item for this order'
                });
            }
            res.status(400).json({ success: false, error: error.message });
        }
    }

    async deleteReview(req, res) {
        try {
            const { reviewId } = req.params;
            const result = await reviewService.deleteReview(reviewId);
            res.json(result);
        } catch (error) {
            console.error("Error deleting review:", error);
            res.status(500).json({ success: false, error: error.message });
        }
    }
}

module.exports = new ReviewController(); 