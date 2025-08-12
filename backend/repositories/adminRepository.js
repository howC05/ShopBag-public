const Admins = require('../models/Admins');

class AdminRepository {
    async findByEmail(email) {
        return await Admins.findOne({ email });
    }
}

module.exports = new AdminRepository(); 