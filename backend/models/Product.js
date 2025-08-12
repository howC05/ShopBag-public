const mongoose = require('mongoose');

// Schema for creating a product
const Product = mongoose.model('Product', {
    id: {
        type: Number,
        required: true,
        unique: true,
    },
    name: {
        type: String,
        required: true,
    },
    description:{
        type: String,
        required: true,
    },
    price: {
        type: Number,
        required: true,
    },
    isDiscounted: {
        type: Boolean,
        default: false,
    },
    discountedPrice: {
        type: Number,
    },
    quantity: {
        type: Number,
        required: true,
    },
    threshold: {
        type: Number,
        required: true,
    },
    category: {
        type: String,
        required: true,
    },
    image: {
        type: String,
        required: true,
    },
    date: {
        type: Date,
        default: Date.now,
    },
    customizable:{
        type: Boolean,
        required: true,
    },
    materials: [
        {
            id: Number,
            name: String,
        }
    ],
})

module.exports = Product;