const { Order } = require('../models/sql');
const { isConfigured, stripe } = require('../services/stripeService');

// POST /api/payments/webhook
// Stripe calls this after a payment completes. The route receives the RAW
// body (server.js skips JSON parsing for this path) because Stripe's
// signature check needs the exact bytes it signed.
exports.stripeWebhook = async (req, res) => {
  if (!isConfigured() || !process.env.STRIPE_WEBHOOK_SECRET) {
    // Nothing real to verify in development — acknowledge and move on.
    return res.json({ received: true, note: 'webhook not configured' });
  }

  const sig = req.headers['stripe-signature'];

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.warn('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const orderId = session.metadata && session.metadata.orderId;

    if (orderId) {
      const order = await Order.findByPk(orderId);
      if (order && order.status === 'pending') {
        await order.update({
          status: 'paid',
          stripePaymentStatus: session.payment_status || 'paid',
        });
        // Order confirmation email gets wired here in the SES step.
      }
    }
  }

  res.json({ received: true });
};
