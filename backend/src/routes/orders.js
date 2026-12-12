const express = require('express');
const router = express.Router();
const { checkout, myOrders, getOrder, cancelOrder } = require('../controllers/orderController');
const { authenticate, requireAuth } = require('../middleware/auth');

// Guest checkout allowed — shipping info + email travel in the body
router.post('/checkout', authenticate, checkout);

// Order history requires an account
router.get('/mine', authenticate, requireAuth, myOrders);

// Single order lookup — used by the confirmation page for guests and users alike
router.get('/:id', authenticate, getOrder);

// Cancel an unpaid order
router.put('/:id/cancel', authenticate, cancelOrder);

module.exports = router;
