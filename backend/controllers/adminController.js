const adminRepository = require('../repositories/adminRepository');
const admin = require('firebase-admin');
const userService = require('../services/userService');
const productService = require('../services/productService');
const materialService = require('../services/materialService');
const orderService = require('../services/orderService');

class AdminController {
    async login(req, res) {
        const { email, idToken } = req.body;
        
        console.log('Received login request for:', email);

        try {
            const decodedToken = await admin.auth().verifyIdToken(idToken);
            
            if (decodedToken.email !== email) {
                return res.status(401).json({ 
                    success: false, 
                    errors: "Email mismatch between Firebase and admin credentials" 
                });
            }

            const adminUser = await adminRepository.findByEmail(email);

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
    }

    async getDashboardSummary(req, res) {
        try {
            const totalProducts = await productService.getAllProductsCount();
            const totalOrders = await orderService.getAllOrdersCount();
            const totalCustomers = await userService.getAllUsersCount();
            const { totalRevenue } = await orderService.getDashboardSummary();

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
    }

    async getLowStock(req, res) {
        try {
            const products = await productService.getLowStockProducts();
            const materials = await materialService.getLowStockMaterials();
            
            res.json({
                success: true,
                products: products.products,
                materials: materials.materials
            });
        } catch (error) {
            console.error('Error fetching low stock items:', error);
            res.status(500).json({ success: false, error: 'Failed to fetch low stock items' });
        }
    }
}

module.exports = new AdminController(); 