const mongoose = require('mongoose');

// Schema for creating a user
const Admins = mongoose.model('Admins', {
    email: {
        type: String,
        required: true,
        unique: true,
    }
})

module.exports = Admins;