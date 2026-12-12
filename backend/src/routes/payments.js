const express = require('express');
const router = express.Router();
const { stripeWebhook } = require('../controllers/paymentController');

// server.js deliberately skips express.json() for this path so the raw
// request body reaches Stripe's signature verification intact.
router.post('/webhook', stripeWebhook);

module.exports = router;
