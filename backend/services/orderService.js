const orderRepository = require('../repositories/orderRepository');
const userService = require('./userService');
const productService = require('./productService');
const nodemailer = require('nodemailer');

// Configure nodemailer transporter (example: Gmail, replace with your credentials)
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER, // set in your .env
        pass: process.env.EMAIL_PASS  // set in your .env
    }
});

async function sendOrderShippedEmail(to, orderId, items) {
    const itemList = items.map(item => `- ${item.name} x${item.quantity}`).join('\n');
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to,
        subject: 'Your ShopBag Order Has Shipped!',
        text: `Good news! Your order ${orderId} has been shipped.\n\nOrder Items:\n${itemList}\n\nYou can track your order in your ShopBag account:\nhttps://shopbag-my.vercel.app/my-orders`
    };
    await transporter.sendMail(mailOptions);
}

class OrderService {
    async getAllOrders() {
        const orders = await orderRepository.findAll();
        return { success: true, orders };
    }

    async getOrderById(orderId) {
        const order = await orderRepository.findByOrderId(orderId);
        if (!order) {
            throw new Error('Order not found');
        }
        return { success: true, order };
    }

    async getOrdersByUserId(userId) {
        const orders = await orderRepository.findByUserId(userId);
        return { success: true, orders };
    }

    async getRecentOrders(limit = 5) {
        const orders = await orderRepository.findRecentOrders(limit);
        return { success: true, orders };
    }

    async createOrder(orderData) {
        const order = await orderRepository.create(orderData);
        return { success: true, order };
    }

    async updateOrderStatus(orderId, status) {
        const updatedOrder = await orderRepository.updateStatus(orderId, status);
        if (!updatedOrder) {
            throw new Error('Order not found');
        }
        // Send email if status is shipped
        if (status === 'shipped') {
            try {
                await sendOrderShippedEmail(updatedOrder.userEmail, orderId, updatedOrder.items);
            } catch (emailError) {
                console.error('Failed to send shipped email:', emailError);
            }
        }
        return { success: true, message: 'Order status updated successfully', order: updatedOrder };
    }

    async updateItemStatus(orderId, itemIndex, status) {
        const updatedOrder = await orderRepository.updateItemStatus(orderId, itemIndex, status);
        if (!updatedOrder) {
            throw new Error('Order item not found');
        }
        return { success: true, message: 'Product status updated successfully', order: updatedOrder };
    }

    async deleteOrder(orderId) {
        const deletedOrder = await orderRepository.deleteByOrderId(orderId);
        if (!deletedOrder) {
            throw new Error('Order not found');
        }
        return { success: true, message: 'Order deleted successfully', order: deletedOrder };
    }

    async processWebhookOrder(session) {
        try {
            // Find user by cartSessionId
            const user = await userService.findUserByCartSessionId(session.id);
            if (!user) {
                throw new Error('User not found for session');
            }

            // Check if order already exists
            const existingOrder = await orderRepository.findByPaymentIntentId(session.payment_intent);
            if (existingOrder) {
                return { received: true };
            }

            // Create order ID with timestamp
            const timestamp = Date.now();
            const orderId = `SHBG${timestamp}`;

            // Update stock for the order
            await productService.updateStockForOrder(user.cartData);

            // Create new order
            const newOrder = await orderRepository.create({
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

            // Clear cart data and remove cartSessionId after successful order creation
            await userService.clearCart(user.uid);

            return { received: true, order: newOrder };
        } catch (error) {
            throw error;
        }
    }

    async markOrderAsReceived(orderId, userId) {
        const order = await orderRepository.findByOrderId(orderId);
        if (!order) {
            throw new Error('Order not found');
        }

        // Verify the order belongs to the user
        if (order.userId !== userId) {
            throw new Error('Unauthorized access to order');
        }

        order.status = 'received';
        order.receivedAt = new Date();
        await order.save();

        return {
            success: true,
            message: 'Order marked as received successfully',
            order
        };
    }

    async cancelOrder(orderId, userId) {
        const order = await orderRepository.findByOrderId(orderId);
        if (!order) {
            throw new Error('Order not found');
        }
        // Only the owner can cancel
        if (order.userId !== userId) {
            throw new Error('Unauthorized access to order');
        }
        // Only allow cancellation if order is not shipped, delivered, received, or already cancelled
        const allowedStatuses = ['placed', 'in progress'];
        if (!allowedStatuses.includes(order.status)) {
            throw new Error('Order cannot be cancelled at this stage');
        }
        const cancelledOrder = await orderRepository.cancelOrder(orderId);
        if (!cancelledOrder) {
            throw new Error('Order could not be cancelled');
        }
        return { success: true, message: 'Order cancelled successfully', order: cancelledOrder };
    }

    async getAllOrdersCount() {
        return await orderRepository.countAll();
    }

    async getSalesData() {
        const salesData = await orderRepository.getSalesData();
        return { success: true, data: salesData };
    }

    async getDashboardSummary() {
        const totalOrders = await orderRepository.countAll();
        const completedOrders = await orderRepository.findCompletedOrders();
        const totalRevenue = completedOrders.reduce((sum, order) => sum + order.totalAmount, 0);

        return {
            totalOrders,
            totalRevenue
        };
    }
}

module.exports = new OrderService(); 