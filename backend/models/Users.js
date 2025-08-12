const mongoose = require('mongoose');

// Schema for creating a user
const Users = mongoose.model('Users', {
    uid: {
        type: String,
        required: true,
        unique: true,
    },
    username: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    date: {
        type: Date,
        default: Date.now,
    },
    cartData: {
        type: Array,
        default: [],
    },
    cartSessionId: {
        type: String,
        default: null,
    },
    address: {
        type: String,
    },
    phone: {
        type: String,
    },
})

module.exports = Users;