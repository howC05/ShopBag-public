const admin = require('firebase-admin');

const authenticateFirebaseToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, errors: "Unauthorized" });
    }
    
    const idToken = authHeader.split(' ')[1];
    try {
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        req.user = decodedToken;
        next();
    } catch (error) {
        return res.status(401).json({ success: false, errors: "Unauthorized" });
    }
};

module.exports = { authenticateFirebaseToken }; 