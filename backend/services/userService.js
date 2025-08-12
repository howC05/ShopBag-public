const userRepository = require('../repositories/userRepository');
const admin = require('firebase-admin');

class UserService {
    async createUser(userData) {
        try {
            // Create user in Firebase Authentication
            const firebaseUser = await admin.auth().createUser({
                email: userData.email,
                password: userData.password,
                emailVerified: false,
            });

            // Create user in MongoDB
            const user = await userRepository.create({
                uid: firebaseUser.uid,
                username: userData.username,
                email: userData.email,
                cartData: [],
                address: null,
                phone: null,
            });

            return { success: true, user };
        } catch (error) {
            // If Firebase user was created but MongoDB save failed, delete the Firebase user
            if (error.message.includes('email-already-exists')) {
                throw new Error('The email address is already in use by another account.');
            }
            throw error;
        }
    }

    async signInUser(idToken) {
        try {
            const decodedToken = await admin.auth().verifyIdToken(idToken);
            const user = await userRepository.findByUid(decodedToken.uid);
            
            if (!user) {
                throw new Error('User not found');
            }

            return { success: true, user };
        } catch (error) {
            throw new Error('Unauthorized');
        }
    }

    async saveUser(uid, email, username, idToken) {
        try {
            const decodedToken = await admin.auth().verifyIdToken(idToken);
            if (decodedToken.uid !== uid) {
                throw new Error('Unauthorized request');
            }

            const existingUser = await userRepository.findByEmail(email);
            if (existingUser) {
                return { success: true, message: 'User already exists in MongoDB' };
            }

            const user = await userRepository.create({
                uid,
                username,
                email,
                cartData: [],
                address: null,
                phone: null,
            });

            return { success: true, message: 'User saved to MongoDB', user };
        } catch (error) {
            throw error;
        }
    }

    async getUserProfile(uid) {
        const user = await userRepository.findByUid(uid);
        if (!user) {
            throw new Error('User not found');
        }
        return { success: true, user };
    }

    async updateUserProfile(uid, updateData) {
        const updatedUser = await userRepository.updateByUid(uid, updateData);
        if (!updatedUser) {
            throw new Error('User not found');
        }
        return { success: true, user: updatedUser };
    }

    async saveCart(uid, cartData) {
        const updatedUser = await userRepository.updateCartData(uid, cartData);
        if (!updatedUser) {
            throw new Error('User not found');
        }
        return { success: true, message: 'Cart saved successfully', cartData: updatedUser.cartData };
    }

    async updateCartSession(uid, cartData, cartSessionId) {
        const result = await userRepository.updateCartSession(uid, cartData, cartSessionId);
        return { success: true, message: 'Cart session updated successfully' };
    }

    async clearCart(uid) {
        await userRepository.clearCart(uid);
        return { success: true, message: 'Cart cleared successfully' };
    }

    async findUserByCartSessionId(cartSessionId) {
        return await userRepository.findByCartSessionId(cartSessionId);
    }

    async getAllUsersCount() {
        return await userRepository.countAll();
    }
}

module.exports = new UserService(); 