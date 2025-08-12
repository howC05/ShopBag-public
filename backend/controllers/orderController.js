const orderService = require('../services/orderService');

class OrderController {
    async getAllOrders(req, res) {
        try {
            const result = await orderService.getAllOrders();
            res.json(result);
        } catch (error) {
            console.log("Error fetching orders: " + error.message);
            res.status(400).json({ error: error.message });
        }
    }

    async getOrderById(req, res) {
        try {
            const result = await orderService.getOrderById(req.params.orderId);
            res.json(result);
        } catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    }

    async getOrdersByUserId(req, res) {
        try {
            const result = await orderService.getOrdersByUserId(req.user.uid);
            res.json(result);
        } catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    }

    async getRecentOrders(req, res) {
        try {
            const result = await orderService.getRecentOrders();
            res.json(result);
        } catch (error) {
            console.error('Error fetching recent orders:', error);
            res.status(500).json({ success: false, error: 'Failed to fetch recent orders' });
        }
    }

    async updateOrderStatus(req, res) {
        try {
            const { orderId, status } = req.body;
            const result = await orderService.updateOrderStatus(orderId, status);
            res.json(result);
        } catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    }

    async updateItemStatus(req, res) {
        try {
            const { orderId, itemIndex, status } = req.body;
            const result = await orderService.updateItemStatus(orderId, itemIndex, status);
            res.json(result);
        } catch (error) {
            console.error('Update product status error:', error);
            return res.status(400).json({ success: false, error: error.message });
        }
    }

    async deleteOrder(req, res) {
        try {
            const { orderId } = req.body;
            const result = await orderService.deleteOrder(orderId);
            res.json(result);
        } catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    }

    async markOrderAsReceived(req, res) {
        try {
            const { orderId } = req.params;
            const result = await orderService.markOrderAsReceived(orderId, req.user.uid);
            res.json(result);
        } catch (error) {
            console.error('Error marking order as received:', error);
            res.status(500).json({ 
                success: false, 
                error: error.message 
            });
        }
    }

    async getSalesData(req, res) {
        try {
            const result = await orderService.getSalesData();
            res.json(result);
        } catch (error) {
            console.error('Error fetching sales data:', error);
            res.status(500).json({ success: false, error: 'Failed to fetch sales data' });
        }
    }

    async cancelOrder(req, res) {
        try {
            const { orderId } = req.params;
            const result = await orderService.cancelOrder(orderId, req.user.uid);
            res.json(result);
        } catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    }
}

module.exports = new OrderController(); 