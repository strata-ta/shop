const Stripe = require('stripe');

// Lazily construct the Stripe client only when a real key is present,
// so the server starts fine with placeholder credentials during development.
let stripeClient = null;

const getKey = () => process.env.STRIPE_SECRET_KEY || '';

const isConfigured = () => {
  const key = getKey();
  return key.startsWith('sk_') && key.length > 30 && key !== 'sk_test_placeholder';
};

const getStripe = () => {
  if (!stripeClient && isConfigured()) {
    stripeClient = new Stripe(getKey());
  }
  return stripeClient;
};

// A small proxy so callers can write `stripe.checkout.sessions.create(...)`
// and get a clear error instead of a crash when Stripe isn't configured yet.
module.exports.stripe = new Proxy({}, {
  get(_target, prop) {
    const client = getStripe();
    if (!client) {
      throw new Error('Stripe not configured — set STRIPE_SECRET_KEY in backend/.env');
    }
    return client[prop];
  },
});

module.exports.isConfigured = isConfigured;
