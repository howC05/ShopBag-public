const materialService = require('../services/materialService');

class MaterialController {
    async getAllMaterials(req, res) {
        try {
            const result = await materialService.getAllMaterials();
            res.json(result);
        } catch (error) {
            console.log("Error fetching materials: " + error.message);
            res.status(400).json({ error: error.message });
        }
    }

    async getMaterialById(req, res) {
        try {
            const materialId = parseInt(req.query.id || req.body.id, 10);
            if (isNaN(materialId)) {
                return res.status(400).json({ success: false, error: 'Invalid material ID' });
            }
            const result = await materialService.getMaterialById(materialId);
            res.json(result);
        } catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    }

    async createMaterial(req, res) {
        try {
            const result = await materialService.createMaterial(req.body);
            res.status(201).json(result);
        } catch (error) {
            console.log("Error adding material: " + error.message);
            res.status(400).json({ success: false, error: error.message });
        }
    }

    async updateMaterial(req, res) {
        try {
            const result = await materialService.updateMaterial(req.body.id, req.body);
            res.json(result);
        } catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    }

    async deleteMaterial(req, res) {
        try {
            const result = await materialService.deleteMaterial(req.body.id);
            res.json(result);
        } catch (error) {
            console.log("Error deleting material: " + error.message);
            res.status(400).json({ error: error.message });
        }
    }
}

module.exports = new MaterialController(); 