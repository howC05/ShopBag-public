require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const cors = require('cors');
const admin = require('firebase-admin');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Import controllers
const userController = require('./controllers/userController');
const productController = require('./controllers/productController');
const materialController = require('./controllers/materialController');
const orderController = require('./controllers/orderController');
const reviewController = require('./controllers/reviewController');
const adminController = require('./controllers/adminController');
const paymentController = require('./controllers/paymentController');
const webhookController = require('./controllers/webhookController');

// Import services
const userService = require('./services/userService');
const productService = require('./services/productService');
const materialService = require('./services/materialService');
const orderService = require('./services/orderService');
const reviewService = require('./services/reviewService');

// Import middleware
const { authenticateFirebaseToken } = require('./middleware/auth');

// Import repositories
const adminRepository = require('./repositories/adminRepository');

const app = express();
const port = process.env.PORT || 4000;

// =============================================
// WEBHOOK ENDPOINT
// =============================================

app.post('/webhook', express.raw({type: 'application/json'}), webhookController.handleWebhook);

// =============================================
// MIDDLEWARE SETUP
// =============================================

app.use(express.json({ limit: '50mb' }));
app.use(cors({
    origin: [
        process.env.FRONTEND_URL,
        process.env.ADMIN_URL,
        'https://shopbag-my.vercel.app',
        'https://shopbag-admin.vercel.app',
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

// Image Storage Configuration
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// =============================================
// DATABASE CONNECTION
// =============================================

const connectWithRetry = async () => {
    const maxRetries = 5;
    let retries = 0;

    while (retries < maxRetries) {
        try {
            await mongoose.connect(process.env.MONGODB_URI, {
                useNewUrlParser: true,
                useUnifiedTopology: true,
                serverSelectionTimeoutMS: 5000,
                socketTimeoutMS: 45000,
                family: 4,
                retryWrites: true,
                retryReads: true
            });
            console.log('Connected to MongoDB successfully');
            return true;
        } catch (err) {
            retries++;
            console.error(`MongoDB connection attempt ${retries} failed:`, err);
            if (retries === maxRetries) {
                console.error('Max retries reached. Could not connect to MongoDB');
                return false;
            }
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }
    return false;
};

// Add connection event handlers
mongoose.connection.on('connected', () => {
    console.log('Mongoose connected to MongoDB');
});

mongoose.connection.on('error', (err) => {
    console.error('Mongoose connection error:', err);
});

mongoose.connection.on('disconnected', () => {
    console.log('Mongoose disconnected from MongoDB');
    connectWithRetry();
});

// Handle process termination
process.on('SIGINT', async () => {
    try {
        await mongoose.connection.close();
        console.log('Mongoose connection closed through app termination');
        process.exit(0);
    } catch (err) {
        console.error('Error during mongoose connection closure:', err);
        process.exit(1);
    }
});

// =============================================
// FIREBASE INITIALIZATION
// =============================================

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
    });
}

// =============================================
// UPLOAD ENDPOINTS
// =============================================

app.post('/upload-product-image', upload.single('product'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: 0, error: 'No file uploaded' });
        }

        const base64Image = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
        
        res.json({
            success: 1,
            image_url: base64Image
        });
    } catch (error) {
        res.status(500).json({ success: 0, error: error.message });
    }
});

app.post('/upload-material-image', upload.single('material'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: 0, error: 'No file uploaded' });
        }

        const base64Image = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
        
        res.json({
            success: 1,
            image_url: base64Image
        });
    } catch (error) {
        res.status(500).json({ success: 0, error: error.message });
    }
});

app.post('/upload-text-image', upload.single('text'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: 0, error: 'No file uploaded' });
        }

        const base64Image = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
        
        res.json({
            success: 1,
            image_url: base64Image
        });
    } catch (error) {
        res.status(500).json({ success: 0, error: error.message });
    }
});

// =============================================
// ADMIN ENDPOINTS
// =============================================

// Admin Authentication
app.post('/login', adminController.login);

// Admin Product Management
app.post('/add-product', authenticateFirebaseToken, productController.createProduct);
app.delete('/delete-product', authenticateFirebaseToken, productController.deleteProduct);
app.put('/edit-product', authenticateFirebaseToken, productController.updateProduct);
app.get('/all-products', authenticateFirebaseToken, productController.getAllProductsAdmin);

// Admin Material Management
app.post('/add-material', authenticateFirebaseToken, materialController.createMaterial);
app.delete('/delete-material', authenticateFirebaseToken, materialController.deleteMaterial);
app.put('/edit-material', authenticateFirebaseToken, materialController.updateMaterial);
app.get('/all-materials', authenticateFirebaseToken, materialController.getAllMaterials);

// Admin Order Management
app.get('/all-orders', authenticateFirebaseToken, orderController.getAllOrders);
app.get('/order-details/:orderId', authenticateFirebaseToken, orderController.getOrderById);
app.put('/update-order-status', authenticateFirebaseToken, orderController.updateOrderStatus);
app.put('/update-product-status', authenticateFirebaseToken, orderController.updateItemStatus);
app.delete('/delete-order', authenticateFirebaseToken, orderController.deleteOrder);

// Dashboard Summary Endpoint
app.get('/dashboard-summary', authenticateFirebaseToken, adminController.getDashboardSummary);

// Low Stock Endpoint
app.get('/low-stock', authenticateFirebaseToken, adminController.getLowStock);

// Recent Orders Endpoint
app.get('/recent-orders', authenticateFirebaseToken, orderController.getRecentOrders);

// Sales Data Endpoint
app.get('/sales-data', authenticateFirebaseToken, orderController.getSalesData);

// Admin Review Management
app.get('/all-reviews', authenticateFirebaseToken, reviewController.getAllReviews);
app.delete('/delete-review/:reviewId', authenticateFirebaseToken, reviewController.deleteReview);

// =============================================
// CUSTOMER ENDPOINTS
// =============================================

// Customer Authentication
app.post('/sign-up', userController.signUp);
app.post('/sign-in', userController.signIn);
app.post('/save-user', userController.saveUser);

// Customer Profile Management
app.get('/user-profile', authenticateFirebaseToken, userController.getUserProfile);
app.put('/edit-profile', authenticateFirebaseToken, userController.updateUserProfile);

// Customer Product Browsing
app.get('/products', productController.getAllProducts);
app.get('/product-categories', productController.getProductCategories);
app.get('/product-details/:id', productController.getProductById);
app.get('/new-arrivals', productController.getNewArrivals);
app.get('/promotions', productController.getPromotions);

// Material details
app.get('/material-details', materialController.getMaterialById);

// Customer Cart Management
app.post('/save-cart', userController.saveCart);
app.post('/validate-cart', authenticateFirebaseToken, productController.validateCart);

// Customer Order Management
app.get('/my-orders', authenticateFirebaseToken, orderController.getOrdersByUserId);
app.get('/order-details/:orderId', authenticateFirebaseToken, orderController.getOrderById);
app.put('/cancel-order/:orderId', authenticateFirebaseToken, orderController.cancelOrder);

// =============================================
// PAYMENT ENDPOINTS
// =============================================

app.post('/create-payment-intent', authenticateFirebaseToken, paymentController.createPaymentIntent);
app.post('/confirm-payment', authenticateFirebaseToken, paymentController.confirmPayment);
app.post('/create-checkout-session', authenticateFirebaseToken, paymentController.createCheckoutSession);
app.put('/received-order/:orderId', authenticateFirebaseToken, orderController.markOrderAsReceived);

// =============================================
// REVIEW ENDPOINTS
// =============================================

app.get('/product-reviews/:productId', reviewController.getReviewsByProductId);
app.get('/order-reviews/:orderId', reviewController.getReviewsByOrderId);
app.post('/product-reviews', reviewController.createReview);

// =============================================
// ROOT AND ERROR HANDLING
// =============================================

app.get('/', (req, res) => {
    res.json({
        status: 'success',
        message: 'ShopBag API is running',
        version: '2.0.0'
    });
});

app.use((req, res) => {
    res.status(404).json({
        status: 'error',
        message: 'Route not found'
    });
});

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        status: 'error',
        message: 'Something went wrong!',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// =============================================
// START SERVER
// =============================================

connectWithRetry().then(connected => {
    if (connected) {
        app.listen(port, (error) => {
            if (!error) {
                console.log("Server is running on port " + port);
            } else {
                console.log("Error occurred: " + error);
            }
        });
    } else {
        console.error('Failed to connect to MongoDB. Server not started.');
        process.exit(1);
    }
});

module.exports = app; 