const Review = require('../models/Review');

class ReviewRepository {
    async findAll() {
        return await Review.find({}).sort({ date: -1 });
    }

    async findByProductId(productId) {
        return await Review.find({ productId: parseInt(productId) })
            .sort({ date: -1 });
    }

    async findByOrderId(orderId) {
        return await Review.find({ orderId })
            .sort({ date: -1 });
    }

    async findByOrderAndItem(orderId, itemIndex) {
        return await Review.findOne({
            orderId,
            itemIndex
        });
    }

    async create(reviewData) {
        const review = new Review(reviewData);
        return await review.save();
    }

    async deleteById(reviewId) {
        return await Review.findByIdAndDelete(reviewId);
    }
}

module.exports = new ReviewRepository(); 