const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
    orderId: {
        type: String,
        required: true,
        unique: true
    },
    userId: {
        type: String,
        required: true
    },
    userEmail: {
        type: String,
        required: true
    },
    username: {
        type: String,
        required: true
    },
    phone: {
        type: String,
        required: true
    },
    address: {
        type: String,
        required: true
    },
    items: [{
        id: {
            type: Number,
            required: true
        },
        name: String,
        price: Number,
        quantity: Number,
        image: String,
        selectedMaterials: [{
            name: String,
            price: Number,
            text: String,
            color: String,
            fontStyle: String
        }],
        status: {
            type: String,
            enum: ['placed', 'in progress', 'completed'],
            default: 'placed'
        }
    }],
    totalAmount: {
        type: Number,
        required: true
    },
    status: {
        type: String,
        enum: ['placed', 'completed', 'cancelled', 'refunded', 'shipped', 'delivered', 'in progress', 'on-delivery', 'received' ],
        default: 'placed'
    },
    paymentIntentId: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    receivedAt: {
        type: Date,
        default: null
    }
});

module.exports = mongoose.model('Orders', OrderSchema); 