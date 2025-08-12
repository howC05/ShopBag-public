const Material = require('../models/Materials');

class MaterialRepository {
    async findAll() {
        return await Material.find({});
    }

    async findById(id) {
        return await Material.findOne({ id });
    }

    async findLowStock() {
        return await Material.find({
            $expr: { $lt: ["$quantity", "$threshold"] }
        });
    }

    async create(materialData) {
        const material = new Material(materialData);
        return await material.save();
    }

    async updateById(id, updateData) {
        return await Material.findOneAndUpdate(
            { id },
            updateData,
            { new: true }
        );
    }

    async deleteById(id) {
        return await Material.findOneAndDelete({ id });
    }

    async updateStock(id, quantity) {
        return await Material.findOneAndUpdate(
            { id, quantity: { $gte: quantity } },
            { $inc: { quantity: -quantity } }
        );
    }

    async getHighestId() {
        const lastMaterial = await Material.findOne({}).sort({ id: -1 });
        return lastMaterial ? lastMaterial.id : 0;
    }
}

module.exports = new MaterialRepository(); 