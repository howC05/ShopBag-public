const Orders = require('../models/Orders');

class OrderRepository {
    async findAll() {
        return await Orders.find({});
    }

    async findByOrderId(orderId) {
        return await Orders.findOne({ orderId });
    }

    async findByUserId(userId) {
        return await Orders.find({ userId });
    }

    async findByPaymentIntentId(paymentIntentId) {
        return await Orders.findOne({ paymentIntentId });
    }

    async create(orderData) {
        const order = new Orders(orderData);
        return await order.save();
    }

    async updateStatus(orderId, status) {
        return await Orders.findOneAndUpdate(
            { orderId },
            { status },
            { new: true }
        );
    }

    async updateItemStatus(orderId, itemIndex, status) {
        const order = await Orders.findOne({ orderId });
        if (order && order.items[itemIndex]) {
            order.items[itemIndex].status = status;
            return await order.save();
        }
        return null;
    }

    async deleteByOrderId(orderId) {
        return await Orders.findOneAndDelete({ orderId });
    }

    async findRecentOrders(limit = 5) {
        return await Orders.find({})
            .sort({ createdAt: -1 })
            .limit(limit);
    }

    async findCompletedOrders() {
        return await Orders.find({ status: { $in: ['completed', 'received'] } });
    }

    async countAll() {
        return await Orders.countDocuments({});
    }

    async getSalesData() {
        return await Orders.aggregate([
            { $match: { status: { $in: ['completed', 'received'] } } },
            { $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                totalSales: { $sum: "$totalAmount" },
                count: { $sum: 1 }
            }},
            { $sort: { _id: 1 } }
        ]);
    }

    async cancelOrder(orderId) {
        // Only allow cancellation if order is not shipped, delivered, received, or already cancelled
        const allowedStatuses = ['placed', 'in progress'];
        const order = await Orders.findOne({ orderId });
        if (!order) return null;
        if (!allowedStatuses.includes(order.status)) return null;
        order.status = 'cancelled';
        await order.save();
        return order;
    }
}

module.exports = new OrderRepository(); 