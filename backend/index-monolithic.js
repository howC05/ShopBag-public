require('dotenv').config(); // Load environment variables from .env file

const port = process.env.PORT || 4000;
const express = require('express');
const app = express();
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const cors = require('cors');
const admin = require('firebase-admin');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY); // Use environment variable
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
const Users = require('./models/Users'); // Importing Users model
const Product = require('./models/Product'); // Importing Product model
const Material = require('./models/Materials'); // Importing Material model
const Admins = require('./models/Admins'); // Importing Admins model
const Orders = require('./models/Orders'); // Import the Orders model
const Review = require('./models/Review');

// =============================================
// WEBHOOK ENDPOINT - MUST BE FIRST
// =============================================
app.post('/webhook', express.raw({type: 'application/json'}), async (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;

    try {
        if (!sig) {
            console.error('No Stripe signature found in request headers');
            return res.status(400).send('No Stripe signature found');
        }

        if (!process.env.STRIPE_WEBHOOK_SECRET) {
            console.error('STRIPE_WEBHOOK_SECRET is not configured');
            return res.status(500).send('Webhook secret not configured');
        }

        try {
            event = stripe.webhooks.constructEvent(
                req.body,
                sig,
                process.env.STRIPE_WEBHOOK_SECRET
            );
            console.log('Webhook signature verified successfully. Event type:', event.type);
        } catch (err) {
            console.error('Webhook signature verification failed:', {
                error: err.message,
                signature: sig,
                body: req.body.toString().substring(0, 100) + '...'
            });
            return res.status(400).send(`Webhook Error: ${err.message}`);
        }

        console.log('Processing webhook event:', {
            type: event.type,
            id: event.id,
            data: event.data.object
        });

        switch (event.type) {
            case 'checkout.session.completed':
                const session = event.data.object;
                console.log('Checkout session completed - Full session data:', {
                    sessionId: session.id,
                    customerEmail: session.customer_email,
                    metadata: session.metadata,
                    paymentStatus: session.payment_status,
                    status: session.status,
                    paymentIntentId: session.payment_intent,
                    amountTotal: session.amount_total
                });

                try {
                    // Find user by cartSessionId
                    const user = await Users.findOne({ cartSessionId: session.id });
                    console.log('User lookup by cartSessionId result:', {
                        found: !!user,
                        email: user?.email,
                        sessionId: session.id,
                        cartDataLength: user?.cartData?.length,
                        cartSessionId: user?.cartSessionId
                    });

                    if (!user) {
                        console.error('No user found for session:', {
                            sessionId: session.id,
                            customerEmail: session.customer_email,
                            metadataUserId: session.metadata?.userId
                        });
                        
                        // Debug: Log all users with cart session IDs
                        const allUsersWithSession = await Users.find({ 
                            cartSessionId: { $exists: true, $ne: null } 
                        }).select('email uid cartSessionId');
                        
                        console.log('All users with cart session IDs:', allUsersWithSession.map(u => ({
                            email: u.email,
                            uid: u.uid,
                            cartSessionId: u.cartSessionId
                        })));
                        return res.status(404).json({ error: 'User not found for session' });
                    }

                    // Check if order already exists
                    const existingOrder = await Orders.findOne({ 
                        paymentIntentId: session.payment_intent 
                    });

                    if (existingOrder) {
                        console.log('Order already exists:', {
                            orderId: existingOrder.orderId,
                            paymentIntentId: session.payment_intent
                        });
                        return res.json({ received: true });
                    }

                    // Create order ID with timestamp
                    const timestamp = Date.now();
                    const orderId = `SHBG${timestamp}`;

                    console.log('Creating order with data:', {
                        orderId: orderId,
                        userId: user.uid,
                        userEmail: user.email,
                        cartDataLength: user.cartData.length,
                        totalAmount: session.amount_total / 100,
                        paymentIntentId: session.payment_intent
                    });

                    // Update product and material quantities atomically
                    let stockError = false;
                    for (const item of user.cartData) {
                        // Atomic product stock decrement
                        const productUpdate = await Product.findOneAndUpdate(
                            { id: item.id, quantity: { $gte: item.quantity } },
                            { $inc: { quantity: -item.quantity } }
                        );
                        if (!productUpdate) {
                            console.error(`Insufficient stock for product ${item.name} (ID: ${item.id}) during order ${orderId}`);
                            stockError = true;
                            break;
                        }
                        // Atomic material stock decrement
                        if (item.selectedMaterials && item.selectedMaterials.length > 0) {
                            for (const mat of item.selectedMaterials) {
                                // Skip stock validation for custom text materials
                                if (mat.name && mat.name.startsWith('Custom Text')) {
                                    continue;
                                }
                                // Skip materials without IDs (custom text materials)
                                if (!mat.id) {
                                    continue;
                                }
                                const matUpdate = await Material.findOneAndUpdate(
                                    { id: mat.id, quantity: { $gte: item.quantity } },
                                    { $inc: { quantity: -item.quantity } }
                                );
                                if (!matUpdate) {
                                    console.error(`Insufficient stock for material ${mat.name} (ID: ${mat.id}) in product ${item.name} during order ${orderId}`);
                                    stockError = true;
                                    break;
                                }
                            }
                        }
                        if (stockError) break;
                    }

                    if (stockError) {
                        console.error(`Order ${orderId} failed due to insufficient stock. No stock decremented.`);
                        return res.status(400).json({ error: 'Insufficient stock to fulfill order.' });
                    }

                    console.log('Product and material quantities updated for order:', orderId);

                    // Create new order
                    const newOrder = new Orders({
                        orderId: orderId,
                        userId: user.uid,
                        userEmail: user.email,
                        username: user.username,
                        phone: user.phone,
                        address: user.address,
                        items: user.cartData,
                        totalAmount: session.amount_total / 100,
                        status: 'placed',
                        paymentIntentId: session.payment_intent
                    });

                    // Save the order
                    const savedOrder = await newOrder.save();
                    console.log('Order created successfully:', {
                        orderId: savedOrder.orderId,
                        userId: savedOrder.userId,
                        totalAmount: savedOrder.totalAmount,
                        itemsCount: savedOrder.items.length,
                        mongoId: savedOrder._id
                    });

                    // Clear cart data and remove cartSessionId after successful order creation
                    const clearResult = await Users.updateOne(
                        { _id: user._id },
                        { 
                            $set: { 
                                cartData: [],
                                cartSessionId: null
                            }
                        }
                    );
                    console.log('Cart cleared and session ID removed:', {
                        orderId: orderId,
                        clearResult: clearResult
                    });

                    return res.json({ received: true });
                } catch (error) {
                    console.error('Error handling completed session:', error);
                    console.error('Error details:', {
                        message: error.message,
                        stack: error.stack
                    });
                    return res.status(500).json({ error: 'Error processing order' });
                }
                break;

            default:
                console.log(`Unhandled event type ${event.type}`);
                return res.json({ received: true });
        }
    } catch (err) {
        console.error('Error processing webhook:', err);
        console.error('Error details:', {
            message: err.message,
            stack: err.stack
        });
        return res.status(500).send('Webhook processing failed');
    }
});

// =============================================
// MIDDLEWARE SETUP
// =============================================

// Other middleware
app.use(express.json({ limit: '50mb' })); // Increase JSON body limit
app.use(cors({
    origin: [
        process.env.FRONTEND_URL,
        process.env.ADMIN_URL,
        'http://localhost:5173',
        'http://localhost:3000',
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

// Database connection with mongodb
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
            // Wait for 5 seconds before retrying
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
    // Attempt to reconnect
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

// Initialize Firebase Admin only if it hasn't been initialized
if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
    });
}

// Middleware to verify Firebase token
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

// Image Storage Configuration
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Update the upload endpoints
app.post('/upload-product-image', upload.single('product'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: 0, error: 'No file uploaded' });
        }

        // Convert buffer to base64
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

        // Convert buffer to base64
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

        // Convert buffer to base64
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
app.post('/login', async (req, res) => {
    const { email, idToken } = req.body;
    
    console.log('Received login request for:', email);

    try {
        // Verify Firebase token
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        
        // Check if the email in Firebase token matches the provided email
        if (decodedToken.email !== email) {
            return res.status(401).json({ 
                success: false, 
                errors: "Email mismatch between Firebase and admin credentials" 
            });
        }

        // Find admin in database
        const adminUser = await Admins.findOne({ email });

        if (!adminUser) {
            return res.status(400).json({ 
                success: false, 
                errors: "Admin not found" 
            });
        }

        res.json({
            success: true,
            admin: {
                id: adminUser._id,
                email: adminUser.email
            }
        });
    } catch (error) {
        console.error("Login error:", error);
        if (error.code === 'auth/id-token-expired') {
            return res.status(401).json({ 
                success: false, 
                errors: "Firebase token expired" 
            });
        }
        res.status(500).json({ 
            success: false, 
            errors: "Authentication failed" 
        });
    }
});

// Admin Product Management
app.post('/add-product', authenticateFirebaseToken, async (req, res) => {
    const maxRetries = 3;
    let retryCount = 0;
    
    const attemptSave = async () => {
        try {
            // Always get the highest id
            let last_product = await Product.findOne({}).sort({ id: -1 });
            let id = last_product ? last_product.id + 1 : 1;
            
            const product = new Product({
                id: id,
                name: req.body.name,
                image: req.body.image,
                description: req.body.description,
                quantity: req.body.quantity,
                category: req.body.category,
                date: req.body.date,
                available: req.body.available,
                price: req.body.price,
                isDiscounted: req.body.isDiscounted,
                discountedPrice: req.body.discountedPrice,
                customizable: req.body.customizable,
                materials: req.body.materials,
                threshold: req.body.threshold,
            });
            
            console.log(product);
            await product.save();
            
            res.status(201).json({ success: true, message: 'Product added successfully' });
            console.log("Product added successfully");
            return true; // Success, exit retry loop
            
        } catch (error) {
            console.log("Error adding product: " + error.message);
            
            // Check if it's a duplicate key error
            if (error.code === 11000 && error.message.includes('id_1')) {
                retryCount++;
                if (retryCount < maxRetries) {
                    console.log(`Duplicate key error detected. Retrying... (attempt ${retryCount + 1}/${maxRetries})`);
                    // Wait a bit before retrying to reduce race condition
                    await new Promise(resolve => setTimeout(resolve, 100 * retryCount));
                    return false; // Continue retry loop
                } else {
                    console.log("Max retries reached. Giving up.");
                    res.status(400).json({ 
                        success: false, 
                        error: "Failed to add product after multiple attempts. Please try again." 
                    });
                    return true; // Exit retry loop
                }
            } else {
                // Non-duplicate key error, don't retry
                res.status(400).json({ success: false, error: error.message });
                return true; // Exit retry loop
            }
        }
    };
    
    // Retry loop
    while (retryCount < maxRetries) {
        const success = await attemptSave();
        if (success) break;
    }
});

app.post('/delete-product', authenticateFirebaseToken, async (req, res) => {
    try {
        // Find and delete the product, and store the deleted document
        const deletedProduct = await Product.findOneAndDelete({ id: req.body.id });

        if (!deletedProduct) {
            return res.status(404).json({ error: "Product not found" });
        }

        console.log("Product deleted successfully");
        res.json({
            success: true,
            message: 'Product deleted successfully',
            name: deletedProduct.name, // Access the name from the deleted document
        });
    } catch (error) {
        console.log("Error deleting product: " + error.message);
        res.status(400).json({ error: error.message });
    }
});

app.post('/edit-product', authenticateFirebaseToken, async (req, res) => {
    try {
        const updatedProduct = await Product.findOneAndUpdate(
            { id: req.body.id },
            {
                name: req.body.name,
                image: req.body.image,
                description: req.body.description,
                quantity: req.body.quantity,
                category: req.body.category,
                price: req.body.price,
                isDiscounted: req.body.isDiscounted,
                discountedPrice: req.body.discountedPrice,
                customizable: req.body.customizable,
                materials: req.body.materials,
                threshold: req.body.threshold,
            },
            { new: true }
        );

        if (!updatedProduct) {
            return res.status(404).json({ success: false, error: "Product not found" });
        }

        res.json({ success: true, product: updatedProduct });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

app.get('/all-products', authenticateFirebaseToken, async (req, res) => {
    try {
        const products = await Product.find({});
        res.json({ success: true, products });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Admin Material Management
app.post('/add-material', authenticateFirebaseToken, async (req, res) => {
    const maxRetries = 3;
    let retryCount = 0;
    
    const attemptSave = async () => {
        try {
            // Always get the highest id
            let last_material = await Material.findOne({}).sort({ id: -1 });
            let id = last_material ? last_material.id + 1 : 1;
            
            const material = new Material({
                id: id,
                name: req.body.name,
                image: req.body.image,
                description: req.body.description,
                quantity: req.body.quantity,
                price: req.body.price,
                type: req.body.type,
                threshold: req.body.threshold,
            });
            
            console.log(material);
            await material.save();
            
            res.status(201).json({ success: true, message: 'Material added successfully' });
            console.log("Material added successfully");
            return true; // Success, exit retry loop
            
        } catch (error) {
            console.log("Error adding material: " + error.message);
            
            // Check if it's a duplicate key error
            if (error.code === 11000 && error.message.includes('id_1')) {
                retryCount++;
                if (retryCount < maxRetries) {
                    console.log(`Duplicate key error detected. Retrying... (attempt ${retryCount + 1}/${maxRetries})`);
                    // Wait a bit before retrying to reduce race condition
                    await new Promise(resolve => setTimeout(resolve, 100 * retryCount));
                    return false; // Continue retry loop
                } else {
                    console.log("Max retries reached. Giving up.");
                    res.status(400).json({ 
                        success: false, 
                        error: "Failed to add material after multiple attempts. Please try again." 
                    });
                    return true; // Exit retry loop
                }
            } else {
                // Non-duplicate key error, don't retry
                res.status(400).json({ success: false, error: error.message });
                return true; // Exit retry loop
            }
        }
    };
    
    // Retry loop
    while (retryCount < maxRetries) {
        const success = await attemptSave();
        if (success) break;
    }
});

app.post('/delete-material', authenticateFirebaseToken, async (req, res) => {
    try {
        // Find and delete the material, and store the deleted document
        const deletedMaterial = await Material.findOneAndDelete({ id: req.body.id });

        if (!deletedMaterial) {
            return res.status(404).json({ error: "Material not found" });
        }

        // Remove this material from all products' materials arrays
        await Product.updateMany(
            {},
            { $pull: { materials: { id: req.body.id } } }
        );

        console.log("Material deleted successfully and removed from products");
        res.json({
            success: true,
            message: 'Material deleted successfully',
            name: deletedMaterial.name, // Access the name from the deleted document
        });
    } catch (error) {
        console.log("Error deleting material: " + error.message);
        res.status(400).json({ error: error.message });
    }
});

app.post('/edit-material', authenticateFirebaseToken, async (req, res) => {
    try {
        const updatedMaterial = await Material.findOneAndUpdate(
            { id: req.body.id },
            {
                name: req.body.name,
                price: req.body.price,
                quantity: req.body.quantity,
                description: req.body.description,
                image: req.body.image,
                type: req.body.type,
                threshold: req.body.threshold,
            },
            { new: true }
        );

        if (!updatedMaterial) {
            return res.status(404).json({ success: false, error: "Material not found" });
        }

        res.json({ success: true, message: 'Material updated successfully', material: updatedMaterial });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

app.get('/all-materials', authenticateFirebaseToken, async (req, res) => {
    try {
        const materials = await Material.find({});
        res.json({
            success: true,
            materials: materials,
        });
    } catch (error) {
        console.log("Error fetching materials: " + error.message);
        res.status(400).json({ error: error.message });
    }
});

// Admin Order Management
app.get('/all-orders', authenticateFirebaseToken, async (req, res) => {
    try {
        const orders = await Orders.find({});
        res.json({ success: true, orders });
    } catch (error) {
        console.log("Error fetching orders: " + error.message);
        res.status(400).json({ error: error.message });
    }
});

// Admin Order Details
app.get('/order-details/:orderId', authenticateFirebaseToken, async (req, res) => {
    const { orderId } = req.params;
    try {
        const order = await Orders.findOne({ orderId: orderId });
        if (!order) {
            return res.status(404).json({ success: false, error: "Order not found" });
        }
        res.json({ success: true, order });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

// Admin Order Status Update
app.post('/update-order-status', authenticateFirebaseToken, async (req, res) => {
    const { orderId, status } = req.body;
    try {
        const updatedOrder = await Orders.findOneAndUpdate(
            { orderId: orderId },
            { status: status },
            { new: true }
        );

        if (!updatedOrder) {
            return res.status(404).json({ success: false, error: "Order not found" });
        }
        res.json({ success: true, message: 'Order status updated successfully', order: updatedOrder });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

// Admin Product Status Update
app.post('/update-product-status', authenticateFirebaseToken, async (req, res) => {
    const { orderId, itemIndex, status } = req.body;
    try {
        console.log('Received:', { orderId, itemIndex, status });
        const order = await Orders.findOne({ orderId: orderId });
        console.log('Order found:', !!order, order ? order.items.length : 0);
        if (!order) {
            return res.status(404).json({ success: false, error: "Order not found" });
        }
        if (order.items[itemIndex]) {
            order.items[itemIndex].status = status;
            await order.save();
            return res.json({ success: true, message: 'Product status updated successfully', order });
        } else {
            return res.status(404).json({ success: false, error: "Order item not found" });
        }
    } catch (error) {
        console.error('Update product status error:', error);
        return res.status(400).json({ success: false, error: error.message });
    }
});

app.post('/delete-order', authenticateFirebaseToken, async (req, res) => {
    const { orderId } = req.body;
    try {
        const deletedOrder = await Orders.findOneAndDelete({ orderId: orderId });
        if (!deletedOrder) {
            return res.status(404).json({ success: false, error: "Order not found" });
        }
        res.json({ success: true, message: 'Order deleted successfully', order: deletedOrder });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

// Dashboard Summary Endpoint
app.get('/dashboard-summary', authenticateFirebaseToken, async (req, res) => {
    try {
        const totalProducts = await Product.countDocuments({});
        const totalOrders = await Orders.countDocuments({});
        const totalCustomers = await Users.countDocuments({});

        // Calculate total revenue from 'received' orders
        const revenueOrders = await Orders.find({ status: { $in: ['received'] } });
        const totalRevenue = revenueOrders.reduce((sum, order) => sum + order.totalAmount, 0);

        res.json({
            success: true,
            data: {
                totalProducts,
                totalOrders,
                totalCustomers,
                totalRevenue,
            }
        });
    } catch (error) {
        console.error('Error fetching dashboard summary:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch dashboard summary' });
    }
});

// Low Stock Endpoint
app.get('/low-stock', authenticateFirebaseToken, async (req, res) => {
    try {
        // Find products where quantity is less than their threshold
        const lowStockProducts = await Product.find({
            $expr: { $lt: ["$quantity", "$threshold"] }
        });
        
        // Find materials where quantity is less than their threshold
        const lowStockMaterials = await Material.find({
            $expr: { $lt: ["$quantity", "$threshold"] }
        });
        
        res.json({
            success: true,
            products: lowStockProducts,
            materials: lowStockMaterials
        });
    } catch (error) {
        console.error('Error fetching low stock items:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch low stock items' });
    }
});

// Recent Orders Endpoint
app.get('/recent-orders', authenticateFirebaseToken, async (req, res) => {
    try {
        const recentOrders = await Orders.find({})
            .sort({ createdAt: -1 })
            .limit(5); // Get the 5 most recent orders

        res.json({ success: true, orders: recentOrders });
    } catch (error) {
        console.error('Error fetching recent orders:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch recent orders' });
    }
});

// Sales Data Endpoint (for chart)
app.get('/sales-data', authenticateFirebaseToken, async (req, res) => {
    try {
        const salesData = await Orders.aggregate([
            { $match: { status: { $in: ['completed', 'received'] } } }, // Only consider completed/received orders for sales
            { $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                totalSales: { $sum: "$totalAmount" },
                count: { $sum: 1 }
            }},
            { $sort: { _id: 1 } } // Sort by date ascending
        ]);

        res.json({ success: true, data: salesData });
    } catch (error) {
        console.error('Error fetching sales data:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch sales data' });
    }
});

// Admin Review Management
app.get('/all-reviews', authenticateFirebaseToken, async (req, res) => {
    try {
        const reviews = await Review.find({})
            .sort({ date: -1 }); // Sort by date, newest first
        res.json({ success: true, reviews });
    } catch (error) {
        console.error("Error fetching reviews:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});

app.delete('/delete-review/:reviewId', authenticateFirebaseToken, async (req, res) => {
    try {
        const { reviewId } = req.params;
        const deletedReview = await Review.findByIdAndDelete(reviewId);
        
        if (!deletedReview) {
            return res.status(404).json({ success: false, error: "Review not found" });
        }
        
        res.json({ success: true, message: "Review deleted successfully" });
    } catch (error) {
        console.error("Error deleting review:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// =============================================
// CUSTOMER ENDPOINTS
// =============================================

// Customer Authentication
app.post('/sign-up', async (req, res) => {
    const { email, password, username } = req.body;
    let firebaseUser = null;

    try {
        // Create user in Firebase Authentication
        firebaseUser = await admin.auth().createUser({
            email: email,
            password: password,
            emailVerified: false, // Explicitly set email as unverified
        });

        // Initialize cart data as empty array
        const cart = [];

        // Create user in MongoDB
        const user = new Users({
            uid: firebaseUser.uid,
            username: username,
            email: email,
            cartData: cart,
            address: null,
            phone: null,
        });

        await user.save();

        res.status(201).json({
            success: true,
            message: "User registered successfully. Please check your email for verification.",
        });
    } catch (error) {
        console.error("Error during sign-up:", error.message);

        // If Firebase user was created but MongoDB save failed, delete the Firebase user
        if (firebaseUser) {
            try {
                await admin.auth().deleteUser(firebaseUser.uid);
                console.log("Rolled back Firebase user creation due to MongoDB save failure");
            } catch (deleteError) {
                console.error("Error deleting Firebase user during rollback:", deleteError.message);
            }
        }

        if (error.message.includes("email-already-exists")) {
            return res.status(400).json({ success: false, errors: "The email address is already in use by another account." });
        }

        res.status(400).json({ success: false, errors: error.message });
    }
});

app.post('/sign-in', async (req, res) => {
    const { idToken } = req.body; // Firebase ID token from the frontend

    try {
        // Verify Firebase ID token
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        const uid = decodedToken.uid;

        // Fetch user data from MongoDB
        const user = await Users.findOne({ uid: uid });
        if (!user) {
            return res.status(404).json({ success: false, errors: "User not found" });
        }

        res.json({
            success: true,
            user: user,
        });
    } catch (error) {
        console.error("Error during sign-in:", error.message);
        res.status(401).json({ success: false, errors: "Unauthorized" });
    }
});

app.post('/save-user', async (req, res) => {
    const { uid, email, username, idToken } = req.body;

    try {
        // Verify Firebase ID token
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        if (decodedToken.uid !== uid) {
            return res.status(403).json({ success: false, errors: "Unauthorized request" });
        }

        // Check if user already exists in MongoDB
        const existingUser = await Users.findOne({ email: email });
        if (existingUser) {
            return res.status(200).json({ success: true, message: "User already exists in MongoDB" });
        }

        // Save user to MongoDB
        const cart = []; // Initialize as empty array

        const user = new Users({
            uid: uid,
            username: username,
            email: email,
            cartData: cart,
            address: null,
            phone: null,
        });

        await user.save();

        res.status(201).json({ success: true, message: "User saved to MongoDB" });
    } catch (error) {
        console.error("Error saving user to MongoDB:", error.message);
        res.status(500).json({ success: false, errors: error.message });
    }
});

// Customer Profile Management
app.get('/user-profile', authenticateFirebaseToken, async (req, res) => {
    try {
        console.log("Fetching user with UID:", req.user.uid); // Log the UID
        const user = await Users.findOne({ uid: req.user.uid });
        if (!user) {
            console.error("User not found in database");
            return res.status(404).json({ success: false, errors: "User not found" });
        }

        res.json({
            success: true,
            user: user,
        });
    } catch (error) {
        console.error("Error fetching user profile:", error); // Log the full error
        res.status(400).json({
            success: false,
            errors: error.message,
            errorName: error.name,
            errorStack: error.stack
        });
    }
});

app.put('/edit-profile', authenticateFirebaseToken, async (req, res) => {
    try {
        const { username, address, phone } = req.body;

        // Update user in MongoDB
        const updatedUser = await Users.findOneAndUpdate(
            { uid: req.user.uid }, // Find user by Firebase UID
            { username, address, phone }, // Update fields
            { new: true } // Return the updated document
        );

        if (!updatedUser) {
            return res.status(404).json({ success: false, errors: "User not found" });
        }

        res.json({ success: true, user: updatedUser });
    } catch (error) {
        console.error("Error updating profile:", error.message);
        res.status(500).json({ success: false, errors: error.message });
    }
});

// Customer Product Browsing
app.get('/products', async (req, res) => {
    try {
        // Return all products, regardless of stock
        const products = await Product.find({});
        res.json({ success: true, products });
    } catch (error) {
        console.error("Error fetching products:", error); // Log the full error
        res.status(400).json({
            success: false,
            error: error.message,
            errorName: error.name,
            errorStack: error.stack
        });
    }
});

// Get all unique product categories
app.get('/product-categories', async (req, res) => {
    try {
        const categories = await Product.distinct('category');
        res.json({ success: true, categories });
    } catch (error) {
        console.error("Error fetching categories:", error);
        res.status(400).json({ success: false, error: error.message });
    }
});

app.get('/product-details/:id', async (req, res) => {
    try {
        const productId = parseInt(req.params.id, 10);
        if (isNaN(productId)) {
            return res.status(400).json({ success: false, error: "Invalid product ID" });
        }
        const product = await Product.findOne({ id: productId });
        if (!product) {
            return res.status(404).json({ success: false, error: "Product not found" });
        }
        res.json({ success: true, product });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

app.get('/material-details', async (req, res) => {
    try {
        const materialId = parseInt(req.query.id, 10);
        if (isNaN(materialId)) {
            return res.status(400).json({ success: false, error: 'Invalid material ID' });
        }
        const material = await Material.findOne({ id: materialId });
        if (!material) return res.status(404).json({ success: false, error: 'Material not found' });
        res.json({ success: true, material });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
});

// Add POST endpoint for material details to increase the quantity
app.post('/material-details', async (req, res) => {
    try {
        const materialId = parseInt(req.body.id, 10);
        if (isNaN(materialId)) {
            return res.status(400).json({ success: false, error: 'Invalid material ID' });
        }
        const material = await Material.findOne({ id: materialId });
        if (!material) return res.status(404).json({ success: false, error: 'Material not found' });
        res.json({ success: true, material });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
});

app.get('/new-arrivals', async (req, res) => {
    try {
        let products = await Product.find({}).sort({ date: -1 }).limit(10); // Fetch the latest 10 products
        res.json({
            success: true,
            products: products,
        });
    } catch (error) {
        console.log("Error fetching new arrivals: " + error.message);
        res.status(400).json({ error: error.message });
    }
});

app.get('/promotions', async (req, res) => {
    try {
        let products = await Product.find({ isDiscounted: true });
        res.json({
            success: true,
            products: products,
        });
    } catch (error) {
        console.log("Error fetching offered products: " + error.message);
        res.status(400).json({ error: error.message });
    }
});

// Customer Cart Management
app.post('/save-cart', async (req, res) => {
    const { cartData } = req.body;
    const authHeader = req.headers.authorization;

    try {
        // If user is authenticated, save to database
        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.split(' ')[1];
            try {
                const decodedToken = await admin.auth().verifyIdToken(token);
                const updatedUser = await Users.findOneAndUpdate(
                    { uid: decodedToken.uid },
                    { $set: { cartData } },
                    { new: true }
                );

                if (!updatedUser) {
                    return res.status(404).json({ success: false, error: "User not found" });
                }

                return res.json({ success: true, message: "Cart saved successfully", cartData: updatedUser.cartData });
            } catch (error) {
                console.error("Error verifying token:", error);
                // Continue to handle as guest cart if token is invalid
            }
        }

        // For non-authenticated users, just return success
        res.json({ success: true, message: "Cart updated successfully", cartData });
    } catch (error) {
        console.error("Error saving cart:", error.message);
        res.status(400).json({ success: false, error: error.message });
    }
});

app.post('/validate-cart', authenticateFirebaseToken, async (req, res) => {
    const { cartData } = req.body;
    try {
        for (const item of cartData) {
            // Check product stock
            const product = await Product.findOne({ id: item.id });
            if (!product || product.quantity < item.quantity) {
                return res.status(400).json({
                    success: false,
                    error: `Insufficient stock for product: ${item.name}`
                });
            }
            // Check material stock if any
            if (item.selectedMaterials && item.selectedMaterials.length > 0) {
                for (const mat of item.selectedMaterials) {
                    // Skip stock validation for custom text materials
                    if (mat.name && mat.name.startsWith('Custom Text')) {
                        continue; 
                    }
                    // Skip materials without IDs (custom text materials)
                    if (!mat.id) {
                        continue;
                    }
                    const material = await Material.findOne({ id: mat.id });
                    if (!material || material.quantity < item.quantity) {
                        return res.status(400).json({
                            success: false,
                            error: `Insufficient stock for material: ${mat.name} in product: ${item.name}`
                        });
                    }
                }
            }
        }
        res.json({ success: true });
    } catch (error) {
        // Log the full error for debugging on Vercel
        console.error("Error validating cart:", error);
        res.status(500).json({ success: false, error: "Internal Server Error during cart validation" });
    }
});

// Customer Order Management
app.get('/my-orders', authenticateFirebaseToken, async (req, res) => {
    try {
        const user = await Users.findOne({ uid: req.user.uid });
        if (!user) {
            return res.status(404).json({ success: false, error: "User not found" });
        }

        const orders = await Orders.find({ userId: user.uid });
        res.json({ success: true, orders });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

app.get('/order-details/:orderId', authenticateFirebaseToken, async (req, res) => {
    try {
        const order = await Orders.findOne({ orderId: req.params.orderId });
        if (!order) {
            return res.status(404).json({ success: false, error: "Order not found" });
        }

        res.json({ success: true, order });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

// =============================================
// PAYMENT ENDPOINTS
// =============================================

app.post('/create-payment-intent', authenticateFirebaseToken, async (req, res) => {
    try {
        const { amount, currency = 'usd' } = req.body;

        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(amount * 100), // Stripe expects amounts in cents
            currency,
            automatic_payment_methods: {
                enabled: true,
            },
        });

        res.json({
            clientSecret: paymentIntent.client_secret,
        });
    } catch (error) {
        res.status(400).json({
            error: error.message,
        });
    }
});

app.post('/confirm-payment', authenticateFirebaseToken, async (req, res) => {
    try {
        const { paymentIntentId } = req.body;

        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

        if (paymentIntent.status === 'succeeded') {
            // Handle successful payment (e.g., update order status, send confirmation email)
            res.json({ success: true, paymentIntent });
        } else {
            res.status(400).json({
                error: 'Payment not successful',
                status: paymentIntent.status,
            });
        }
    } catch (error) {
        res.status(400).json({
            error: error.message,
        });
    }
});

app.post('/create-checkout-session', authenticateFirebaseToken, async (req, res) => {
    try {
        const { cartItems, successUrl, cancelUrl } = req.body;
        console.log('Creating checkout session for user:', {
            userId: req.user.uid,
            email: req.user.email,
            cartItems: cartItems
        });

        // Stock validation before creating Stripe session
        for (const item of cartItems) {
            // Check product stock
            const product = await Product.findOne({ id: item.id });
            if (!product || product.quantity < item.quantity) {
                return res.status(400).json({
                    error: `Insufficient stock for product: ${item.name}`
                });
            }
            // Check material stock if any
            if (item.selectedMaterials && item.selectedMaterials.length > 0) {
                for (const mat of item.selectedMaterials) {
                    // Skip stock validation for custom text materials
                    if (mat.name && mat.name.startsWith('Custom Text')) {
                        continue;
                    }
                    // Skip materials without IDs (custom text materials)
                    if (!mat.id) {
                        continue;
                    }
                    const material = await Material.findOne({ id: mat.id });
                    if (!material || material.quantity < item.quantity) {
                        return res.status(400).json({
                            error: `Insufficient stock for material: ${mat.name} in product: ${item.name}`
                        });
                    }
                }
            }
        }

        // Calculate subtotal
        const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const shippingFee = subtotal < 50 && subtotal > 0 ? 5 : 0;

        // Prepare line items for Stripe
        const line_items = cartItems.map(item => ({
            price_data: {
                currency: 'myr',
                product_data: {
                    name: item.name,
                },
                unit_amount: Math.round(item.price * 100),
            },
            quantity: item.quantity,
        }));

        // Add shipping fee as a line item if needed
        if (shippingFee > 0) {
            line_items.push({
                price_data: {
                    currency: 'myr',
                    product_data: {
                        name: 'Shipping Fee',
                    },
                    unit_amount: Math.round(shippingFee * 100),
                },
                quantity: 1,
            });
        }

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items,
            mode: 'payment',
            success_url: successUrl,
            cancel_url: cancelUrl,
            customer_email: req.user.email,
            metadata: {
                userId: req.user.uid,
                userEmail: req.user.email
            }
        });

        console.log('Created checkout session:', {
            sessionId: session.id,
            userId: req.user.uid,
            userEmail: req.user.email
        });

        // Update user with cart data and session ID
        const updateResult = await Users.updateOne(
            { uid: req.user.uid },
            { 
                $set: { 
                    cartData: cartItems,
                    cartSessionId: session.id
                }
            }
        );
        
        console.log('Updated user with session ID:', {
            matchedCount: updateResult.matchedCount,
            modifiedCount: updateResult.modifiedCount,
            sessionId: session.id
        });

        // Verify the update worked
        const updatedUser = await Users.findOne({ uid: req.user.uid });
        console.log('Verification - User data after update:', {
            userId: req.user.uid,
            cartDataLength: updatedUser?.cartData?.length,
            cartSessionId: updatedUser?.cartSessionId
        });

        res.json({ id: session.id });
    } catch (error) {
        console.error('Error creating checkout session:', error);
        console.error('Error details:', {
            message: error.message,
            stack: error.stack
        });
        res.status(500).json({ error: error.message });
    }
});

app.post('/received-order/:orderId', authenticateFirebaseToken, async (req, res) => {
    try {
        const { orderId } = req.params;
        const order = await Orders.findOne({ orderId: orderId });
        
        if (!order) {
            return res.status(404).json({ 
                success: false, 
                error: "Order not found" 
            });
        }

        order.status = 'received';
        order.receivedAt = new Date();
        await order.save();
        
        res.json({ 
            success: true, 
            message: 'Order marked as received successfully',
            order 
        });
    } catch (error) {
        console.error('Error marking order as received:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// Get product reviews
app.get('/product-reviews/:productId', async (req, res) => {
    try {
        const { productId } = req.params;
        const reviews = await Review.find({ productId: parseInt(productId) })
            .sort({ date: -1 }); // Sort by date, newest first
        res.json({ success: true, reviews });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

// Get reviews for a specific order
app.get('/order-reviews/:orderId', async (req, res) => {
    try {
        const { orderId } = req.params;
        const reviews = await Review.find({ orderId })
            .sort({ date: -1 }); // Sort by date, newest first
        res.json({ success: true, reviews });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

// Add a new review
app.post('/product-reviews', async (req, res) => {
    try {
        const { productId, productName, userId, userName, rating, comment, orderId, itemIndex } = req.body;

        // Validate required fields
        if (!productId || !productName || !userId || !userName || !rating || !comment || !orderId || itemIndex === undefined) {
            return res.status(400).json({
                success: false,
                error: 'All fields are required'
            });
        }

        // Validate rating
        if (rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                error: 'Rating must be between 1 and 5'
            });
        }

        // Check if user has already reviewed this item in this order
        const existingReview = await Review.findOne({
            orderId,
            itemIndex
        });

        if (existingReview) {
            return res.status(400).json({
                success: false,
                error: 'You have already reviewed this item in this order'
            });
        }

        // Create new review
        const review = new Review({
            productId: parseInt(productId),
            productName,
            userId,
            userName,
            rating,
            comment,
            orderId,
            itemIndex
        });

        await review.save();
        res.json({ success: true, review });
    } catch (error) {
        if (error.code === 11000) {
            // Duplicate key error (from the unique index)
            return res.status(400).json({
                success: false,
                error: 'You have already reviewed this item for this order'
            });
        }
        res.status(400).json({ success: false, error: error.message });
    }
});

// Add root route handler
app.get('/', (req, res) => {
    res.json({
        status: 'success',
        message: 'ShopBag API is running',
        version: '1.0.0'
    });
});

// Add 404 handler for undefined routes
app.use((req, res) => {
    res.status(404).json({
        status: 'error',
        message: 'Route not found'
    });
});

// Add error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        status: 'error',
        message: 'Something went wrong!',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// Move the app.listen inside the connection success handler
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

// Export the Express API
module.exports = app;