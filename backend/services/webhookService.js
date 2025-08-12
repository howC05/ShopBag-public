const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const orderService = require('./orderService');

class WebhookService {
    async processWebhookEvent(event) {
        console.log('Processing webhook event:', {
            type: event.type,
            id: event.id,
            data: event.data.object
        });

        switch (event.type) {
            case 'checkout.session.completed':
                return await this.handleCheckoutSessionCompleted(event.data.object);
            
            default:
                console.log(`Unhandled event type ${event.type}`);
                return { received: true };
        }
    }

    async handleCheckoutSessionCompleted(session) {
        console.log('Checkout session completed - Full session data:', {
            sessionId: session.id,
            customerEmail: session.customer_email,
            metadata: session.metadata,
            paymentStatus: session.payment_status,
            status: session.status,
            paymentIntentId: session.payment_intent,
            amountTotal: session.amount_total
        });

        try {
            const result = await orderService.processWebhookOrder(session);
            return result;
        } catch (error) {
            console.error('Error handling completed session:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack
            });
            throw new Error('Error processing order');
        }
    }

    async verifyWebhookSignature(body, signature) {
        if (!signature) {
            throw new Error('No Stripe signature found in request headers');
        }

        if (!process.env.STRIPE_WEBHOOK_SECRET) {
            throw new Error('STRIPE_WEBHOOK_SECRET is not configured');
        }

        try {
            const event = stripe.webhooks.constructEvent(
                body,
                signature,
                process.env.STRIPE_WEBHOOK_SECRET
            );
            console.log('Webhook signature verified successfully. Event type:', event.type);
            return event;
        } catch (err) {
            console.error('Webhook signature verification failed:', {
                error: err.message,
                signature: signature,
                body: body.toString().substring(0, 100) + '...'
            });
            throw new Error(`Webhook Error: ${err.message}`);
        }
    }
}

module.exports = new WebhookService(); 