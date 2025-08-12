const productRepository = require('../repositories/productRepository');
const materialRepository = require('../repositories/materialRepository');

class ProductService {
    async getAllProducts() {
        return await productRepository.findAll();
    }

    async getProductById(id) {
        const product = await productRepository.findById(id);
        if (!product) {
            throw new Error('Product not found');
        }
        return { success: true, product };
    }

    async getNewArrivals(limit = 10) {
        const products = await productRepository.findNewArrivals(limit);
        return { success: true, products };
    }

    async getDiscountedProducts() {
        const products = await productRepository.findDiscounted();
        return { success: true, products };
    }

    async getLowStockProducts() {
        const products = await productRepository.findLowStock();
        return { success: true, products };
    }

    async createProduct(productData) {
        try {
            const highestId = await productRepository.getHighestId();
            const newProduct = {
                id: highestId + 1,
                ...productData
            };
            
            const product = await productRepository.create(newProduct);
            return { success: true, message: 'Product added successfully', product };
        } catch (error) {
            if (error.code === 11000 && error.message.includes('id_1')) {
                throw new Error('Failed to add product after multiple attempts. Please try again.');
            }
            throw error;
        }
    }

    async updateProduct(id, updateData) {
        const updatedProduct = await productRepository.updateById(id, updateData);
        if (!updatedProduct) {
            throw new Error('Product not found');
        }
        return { success: true, product: updatedProduct };
    }

    async deleteProduct(id) {
        const deletedProduct = await productRepository.deleteById(id);
        if (!deletedProduct) {
            throw new Error('Product not found');
        }
        return { 
            success: true, 
            message: 'Product deleted successfully',
            name: deletedProduct.name
        };
    }

    async validateStock(cartItems) {
        for (const item of cartItems) {
            // Check product stock
            const product = await productRepository.findById(item.id);
            if (!product || product.quantity < item.quantity) {
                throw new Error(`Insufficient stock for product: ${item.name}`);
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
                    const material = await materialRepository.findById(mat.id);
                    if (!material || material.quantity < item.quantity) {
                        throw new Error(`Insufficient stock for material: ${mat.name} in product: ${item.name}`);
                    }
                }
            }
        }
        return { success: true };
    }

    async updateStockForOrder(cartItems) {
        let stockError = false;
        
        for (const item of cartItems) {
            // Atomic product stock decrement
            const productUpdate = await productRepository.updateStock(item.id, item.quantity);
            if (!productUpdate) {
                throw new Error(`Insufficient stock for product ${item.name} (ID: ${item.id})`);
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
                    const matUpdate = await materialRepository.updateStock(mat.id, item.quantity);
                    if (!matUpdate) {
                        throw new Error(`Insufficient stock for material ${mat.name} (ID: ${mat.id}) in product ${item.name}`);
                    }
                }
            }
        }
        
        return { success: true };
    }

    async getAllProductsCount() {
        return await productRepository.countAll();
    }

    async getProductCategories() {
        const products = await productRepository.findAll();
        const categories = [...new Set(products.map(product => product.category))];
        return { success: true, categories };
    }
}

module.exports = new ProductService(); 