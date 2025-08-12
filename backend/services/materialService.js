const materialRepository = require('../repositories/materialRepository');
const productRepository = require('../repositories/productRepository');

class MaterialService {
    async getAllMaterials() {
        const materials = await materialRepository.findAll();
        return { success: true, materials };
    }

    async getMaterialById(id) {
        const material = await materialRepository.findById(id);
        if (!material) {
            throw new Error('Material not found');
        }
        return { success: true, material };
    }

    async getLowStockMaterials() {
        const materials = await materialRepository.findLowStock();
        return { success: true, materials };
    }

    async createMaterial(materialData) {
        try {
            const highestId = await materialRepository.getHighestId();
            const newMaterial = {
                id: highestId + 1,
                ...materialData
            };
            
            const material = await materialRepository.create(newMaterial);
            return { success: true, message: 'Material added successfully', material };
        } catch (error) {
            if (error.code === 11000 && error.message.includes('id_1')) {
                throw new Error('Failed to add material after multiple attempts. Please try again.');
            }
            throw error;
        }
    }

    async updateMaterial(id, updateData) {
        const updatedMaterial = await materialRepository.updateById(id, updateData);
        if (!updatedMaterial) {
            throw new Error('Material not found');
        }
        return { success: true, message: 'Material updated successfully', material: updatedMaterial };
    }

    async deleteMaterial(id) {
        const deletedMaterial = await materialRepository.deleteById(id);
        if (!deletedMaterial) {
            throw new Error('Material not found');
        }

        // Remove this material from all products' materials arrays
        await productRepository.updateMaterials(id);

        return { 
            success: true, 
            message: 'Material deleted successfully and removed from products',
            name: deletedMaterial.name
        };
    }
}

module.exports = new MaterialService(); 