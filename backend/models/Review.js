const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
    productId: {
        type: Number,
        required: true
    },
    productName: {
        type: String,
        required: true
    },
    userId: {
        type: String,
        required: true
    },
    userName: {
        type: String,
        required: true
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },
    comment: {
        type: String,
        required: true
    },
    orderId: {
        type: String,
        required: true
    },
    itemIndex: {
        type: Number,
        required: true
    },
    date: {
        type: Date,
        default: Date.now
    }
});

// Compound index to ensure one review per item per order
ReviewSchema.index({ orderId: 1, itemIndex: 1 }, { unique: true });

module.exports = mongoose.model('Review', ReviewSchema); 