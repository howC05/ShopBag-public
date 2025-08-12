const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const userService = require('../services/userService');
const productService = require('../services/productService');

class PaymentController {
    async createPaymentIntent(req, res) {
        try {
            const { amount, currency = 'usd' } = req.body;

            const paymentIntent = await stripe.paymentIntents.create({
                amount: Math.round(amount * 100),
                currency,
                automatic_payment_methods: {
                    enabled: true,
                },
            });

            res.json({
                clientSecret: paymentIntent.client_secret,
            });
        } catch (error) {
            res.status(400).json({
                error: error.message,
            });
        }
    }

    async confirmPayment(req, res) {
        try {
            const { paymentIntentId } = req.body;

            const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

            if (paymentIntent.status === 'succeeded') {
                res.json({ success: true, paymentIntent });
            } else {
                res.status(400).json({
                    error: 'Payment not successful',
                    status: paymentIntent.status,
                });
            }
        } catch (error) {
            res.status(400).json({
                error: error.message,
            });
        }
    }

    async createCheckoutSession(req, res) {
        try {
            const { cartItems, successUrl, cancelUrl } = req.body;
            console.log('Creating checkout session for user:', {
                userId: req.user.uid,
                email: req.user.email,
                cartItems: cartItems
            });

            // Stock validation before creating Stripe session
            await productService.validateStock(cartItems);

            // Calculate subtotal
            const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
            const shippingFee = subtotal < 50 && subtotal > 0 ? 5 : 0;

            // Prepare line items for Stripe
            const line_items = cartItems.map(item => ({
                price_data: {
                    currency: 'myr',
                    product_data: {
                        name: item.name,
                    },
                    unit_amount: Math.round(item.price * 100),
                },
                quantity: item.quantity,
            }));

            // Add shipping fee as a line item if needed
            if (shippingFee > 0) {
                line_items.push({
                    price_data: {
                        currency: 'myr',
                        product_data: {
                            name: 'Shipping Fee',
                        },
                        unit_amount: Math.round(shippingFee * 100),
                    },
                    quantity: 1,
                });
            }

            const session = await stripe.checkout.sessions.create({
                payment_method_types: ['card'],
                line_items,
                mode: 'payment',
                success_url: successUrl,
                cancel_url: cancelUrl,
                customer_email: req.user.email,
                metadata: {
                    userId: req.user.uid,
                    userEmail: req.user.email
                }
            });

            console.log('Created checkout session:', {
                sessionId: session.id,
                userId: req.user.uid,
                userEmail: req.user.email
            });

            // Update user with cart data and session ID
            await userService.updateCartSession(req.user.uid, cartItems, session.id);

            res.json({ id: session.id });
        } catch (error) {
            console.error('Error creating checkout session:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack
            });
            res.status(500).json({ error: error.message });
        }
    }
}

module.exports = new PaymentController(); 