const webhookService = require('../services/webhookService');

class WebhookController {
    async handleWebhook(req, res) {
        const sig = req.headers['stripe-signature'];
        let event;

        try {
            event = await webhookService.verifyWebhookSignature(req.body, sig);
            const result = await webhookService.processWebhookEvent(event);
            return res.json(result);
        } catch (err) {
            console.error('Error processing webhook:', err);
            console.error('Error details:', {
                message: err.message,
                stack: err.stack
            });
            return res.status(500).send('Webhook processing failed');
        }
    }
}

module.exports = new WebhookController(); 