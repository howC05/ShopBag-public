const Product = require('../models/Product');

class ProductRepository {
    async findAll() {
        return await Product.find({});
    }

    async findById(id) {
        return await Product.findOne({ id });
    }

    async findNewArrivals(limit = 10) {
        return await Product.find({}).sort({ date: -1 }).limit(limit);
    }

    async findDiscounted() {
        return await Product.find({ isDiscounted: true });
    }

    async findLowStock() {
        return await Product.find({
            $expr: { $lt: ["$quantity", "$threshold"] }
        });
    }

    async create(productData) {
        const product = new Product(productData);
        return await product.save();
    }

    async updateById(id, updateData) {
        return await Product.findOneAndUpdate(
            { id },
            updateData,
            { new: true }
        );
    }

    async deleteById(id) {
        return await Product.findOneAndDelete({ id });
    }

    async updateStock(id, quantity) {
        return await Product.findOneAndUpdate(
            { id, quantity: { $gte: quantity } },
            { $inc: { quantity: -quantity } }
        );
    }

    async getHighestId() {
        const lastProduct = await Product.findOne({}).sort({ id: -1 });
        return lastProduct ? lastProduct.id : 0;
    }

    async updateMaterials(id, materials) {
        return await Product.updateMany(
            {},
            { $pull: { materials: { id } } }
        );
    }

    async countAll() {
        return await Product.countDocuments({});
    }
}

module.exports = new ProductRepository(); 