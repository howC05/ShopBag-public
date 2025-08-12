const productService = require('../services/productService');

class ProductController {
    async getAllProducts(req, res) {
        try {
            const products = await productService.getAllProducts();
            res.json({ success: true, products });
        } catch (error) {
            console.error("Error fetching products:", error);
            res.status(400).json({
                success: false,
                error: error.message,
                errorName: error.name,
                errorStack: error.stack
            });
        }
    }

    async getProductById(req, res) {
        try {
            const productId = parseInt(req.params.id, 10);
            if (isNaN(productId)) {
                return res.status(400).json({ success: false, error: "Invalid product ID" });
            }
            const result = await productService.getProductById(productId);
            res.json(result);
        } catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    }

    async getProductCategories(req, res) {
        try {
            const result = await productService.getProductCategories();
            res.json(result);
        } catch (error) {
            console.error("Error fetching categories:", error);
            res.status(400).json({ success: false, error: error.message });
        }
    }

    async getNewArrivals(req, res) {
        try {
            const result = await productService.getNewArrivals();
            res.json(result);
        } catch (error) {
            console.log("Error fetching new arrivals: " + error.message);
            res.status(400).json({ error: error.message });
        }
    }

    async getPromotions(req, res) {
        try {
            const result = await productService.getDiscountedProducts();
            res.json(result);
        } catch (error) {
            console.log("Error fetching offered products: " + error.message);
            res.status(400).json({ error: error.message });
        }
    }

    async createProduct(req, res) {
        try {
            const result = await productService.createProduct(req.body);
            res.status(201).json(result);
        } catch (error) {
            console.log("Error adding product: " + error.message);
            res.status(400).json({ success: false, error: error.message });
        }
    }

    async updateProduct(req, res) {
        try {
            const result = await productService.updateProduct(req.body.id, req.body);
            res.json(result);
        } catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    }

    async deleteProduct(req, res) {
        try {
            const result = await productService.deleteProduct(req.body.id);
            res.json(result);
        } catch (error) {
            console.log("Error deleting product: " + error.message);
            res.status(400).json({ error: error.message });
        }
    }

    async getAllProductsAdmin(req, res) {
        try {
            const products = await productService.getAllProducts();
            res.json({ success: true, products });
        } catch (error) {
            res.status(400).json({ error: error.message });
        }
    }

    async validateCart(req, res) {
        try {
            const { cartData } = req.body;
            await productService.validateStock(cartData);
            res.json({ success: true });
        } catch (error) {
            res.status(400).json({
                success: false,
                error: error.message
            });
        }
    }
}

module.exports = new ProductController(); 