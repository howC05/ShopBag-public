const Users = require('../models/Users');

class UserRepository {
    async findByUid(uid) {
        return await Users.findOne({ uid });
    }

    async findByEmail(email) {
        return await Users.findOne({ email });
    }

    async findByCartSessionId(cartSessionId) {
        return await Users.findOne({ cartSessionId });
    }

    async create(userData) {
        const user = new Users(userData);
        return await user.save();
    }

    async updateByUid(uid, updateData) {
        return await Users.findOneAndUpdate(
            { uid },
            updateData,
            { new: true }
        );
    }

    async updateCartData(uid, cartData) {
        return await Users.findOneAndUpdate(
            { uid },
            { $set: { cartData } },
            { new: true }
        );
    }

    async updateCartSession(uid, cartData, cartSessionId) {
        return await Users.updateOne(
            { uid },
            { 
                $set: { 
                    cartData,
                    cartSessionId
                }
            }
        );
    }

    async clearCart(uid) {
        return await Users.updateOne(
            { uid },
            { 
                $set: { 
                    cartData: [],
                    cartSessionId: null
                }
            }
        );
    }

    async findAllWithCartSession() {
        return await Users.find({ 
            cartSessionId: { $exists: true, $ne: null } 
        }).select('email uid cartSessionId');
    }

    async countAll() {
        return await Users.countDocuments({});
    }
}

module.exports = new UserRepository(); 