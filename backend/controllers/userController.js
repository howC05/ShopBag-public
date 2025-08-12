const userService = require('../services/userService');
const admin = require('firebase-admin');

class UserController {
    async signUp(req, res) {
        try {
            const { email, password, username } = req.body;
            const result = await userService.createUser({ email, password, username });
            
            res.status(201).json({
                success: true,
                message: "User registered successfully. Please check your email for verification.",
            });
        } catch (error) {
            console.error("Error during sign-up:", error.message);
            
            if (error.message.includes("email-already-exists")) {
                return res.status(400).json({ 
                    success: false, 
                    errors: "The email address is already in use by another account." 
                });
            }
            
            res.status(400).json({ success: false, errors: error.message });
        }
    }

    async signIn(req, res) {
        try {
            const { idToken } = req.body;
            const result = await userService.signInUser(idToken);
            
            res.json({
                success: true,
                user: result.user,
            });
        } catch (error) {
            console.error("Error during sign-in:", error.message);
            res.status(401).json({ success: false, errors: "Unauthorized" });
        }
    }

    async saveUser(req, res) {
        try {
            const { uid, email, username, idToken } = req.body;
            const result = await userService.saveUser(uid, email, username, idToken);
            
            res.status(201).json(result);
        } catch (error) {
            console.error("Error saving user to MongoDB:", error.message);
            res.status(500).json({ success: false, errors: error.message });
        }
    }

    async getUserProfile(req, res) {
        try {
            const result = await userService.getUserProfile(req.user.uid);
            res.json(result);
        } catch (error) {
            console.error("Error fetching user profile:", error);
            res.status(400).json({
                success: false,
                errors: error.message,
                errorName: error.name,
                errorStack: error.stack
            });
        }
    }

    async updateUserProfile(req, res) {
        try {
            const { username, address, phone } = req.body;
            const result = await userService.updateUserProfile(req.user.uid, { username, address, phone });
            res.json(result);
        } catch (error) {
            console.error("Error updating profile:", error.message);
            res.status(500).json({ success: false, errors: error.message });
        }
    }

    async saveCart(req, res) {
        try {
            const { cartData } = req.body;
            const authHeader = req.headers.authorization;

            if (authHeader && authHeader.startsWith('Bearer ')) {
                const token = authHeader.split(' ')[1];
                try {
                    const decodedToken = await admin.auth().verifyIdToken(token);
                    const result = await userService.saveCart(decodedToken.uid, cartData);
                    return res.json(result);
                } catch (error) {
                    console.error("Error verifying token:", error);
                }
            }

            // For non-authenticated users, just return success
            res.json({ success: true, message: "Cart updated successfully", cartData });
        } catch (error) {
            console.error("Error saving cart:", error.message);
            res.status(400).json({ success: false, error: error.message });
        }
    }

    async validateCart(req, res) {
        try {
            const { cartData } = req.body;
            // This will be handled by productService.validateStock
            res.json({ success: true });
        } catch (error) {
            console.error("Error validating cart:", error);
            res.status(500).json({ success: false, error: "Internal Server Error during cart validation" });
        }
    }
}

module.exports = new UserController(); 