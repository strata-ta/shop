const { sequelize } = require('../config/database');
const { Op } = require('sequelize');
const { Order, OrderItem, Product } = require('../models/sql');
const CartSession = require('../models/nosql/CartSession');
const { sendEmail } = require('../services/emailService');
const { orderConfirmation } = require('../services/emailTemplates');
const { stripe } = require('../services/stripeService');

const cartKey = (req) => (req.user ? req.user.id : req.sessionId);

const stripeConfigured = () => {
  const key = process.env.STRIPE_SECRET_KEY || '';
  // Real keys look like sk_test_51AbCdEfGh... — long and unique.
  // The .env placeholder fails this check on purpose so development
  // falls through to the mock confirmation flow instead of calling Stripe.
  return key.startsWith('sk_') && key.length > 30 && key !== 'sk_test_placeholder';
};

// POST /api/orders/checkout
// Creates the order inside one PostgreSQL transaction, then opens payment.
exports.checkout = async (req, res) => {
  const { street, city, postalCode, country, guestEmail, notes } = req.body;

  const shippingAddress = { street, city, postalCode, country };
  if (!street || !city || !postalCode || !country) {
    return res.status(400).json({ message: 'A complete shipping address is required' });
  }
  if (!req.user && !guestEmail) {
    return res.status(400).json({ message: 'Guest checkout requires an email address' });
  }

  try {
    // 1. Read the cart from MongoDB
    const cart = await CartSession.findOne({ sessionId: cartKey(req) });
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty' });
    }

    const productIds = cart.items.map((i) => i.productId);

    // 2. Re-read authoritative prices and stock from PostgreSQL.
    //    Never trust prices that arrived from the browser.
    const products = await Product.findAll({
      where: { id: { [Op.in]: productIds }, isActive: true },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    for (const item of cart.items) {
      const product = productMap.get(item.productId);
      if (!product) {
        return res.status(409).json({ message: `${item.name} is no longer available` });
      }
      if (product.stock < item.quantity) {
        return res.status(409).json({
          message: `Only ${product.stock} of ${product.name} left in stock`,
        });
      }
    }

    const total = cart.items.reduce(
      (sum, item) => sum + Number(productMap.get(item.productId).price) * item.quantity,
      0
    );

    // 3. Create the order atomically: order row + item rows + stock decrement.
    //    If any insert fails, everything rolls back — no half-written orders.
    const result = await sequelize.transaction(async (t) => {
      const order = await Order.create(
        {
          userId: req.user ? req.user.id : null,
          status: 'pending',
          totalAmount: total.toFixed(2),
          shippingAddress,
          guestEmail: req.user ? null : guestEmail,
          notes: notes || null,
        },
        { transaction: t }
      );

      for (const item of cart.items) {
        const product = productMap.get(item.productId);
        await OrderItem.create(
          {
            orderId: order.id,
            productId: product.id,
            quantity: item.quantity,
            unitPrice: product.price,
            productName: product.name,
          },
          { transaction: t }
        );
        await product.decrement({ stock: item.quantity }, { transaction: t });
      }

      return order;
    });

    // 4. Clear the cart — the items now live in the order.
    await CartSession.findOneAndDelete({ sessionId: cartKey(req) });

    // 5. Open payment. Real Stripe session when configured, mock flow otherwise.
    let paymentUrl = null;
    let mockPayment = false;

    if (stripeConfigured()) {
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        line_items: cart.items.map((item) => {
          const product = productMap.get(item.productId);
          return {
            price_data: {
              currency: 'usd',
              product_data: { name: product.name },
              unit_amount: Math.round(Number(product.price) * 100), // cents
            },
            quantity: item.quantity,
          };
        }),
        metadata: { orderId: result.id },
        customer_email: req.user ? req.user.email : guestEmail,
        success_url: `${process.env.FRONTEND_URL}/order-confirmation?orderId=${result.id}`,
        cancel_url: `${process.env.FRONTEND_URL}/cart`,
      });
      await result.update({ stripePaymentIntentId: session.id });
      paymentUrl = session.url;
    } else {
      mockPayment = true;
    }

    res.status(201).json({
      orderId: result.id,
      total: total.toFixed(2),
      paymentUrl,
      mockPayment,
    });

    // 6. Send the confirmation email — failures never block checkout.
    const emailItems = cart.items.map((item) => {
      const product = productMap.get(item.productId);
      return { productName: product.name, quantity: item.quantity, unitPrice: product.price };
    });
    await sendEmail({
      to: req.user ? req.user.email : guestEmail,
      subject: `Your Shop order ${result.id.slice(0, 8)} — ${total.toFixed(2)} USD`,
      html: orderConfirmation({ order: result, items: emailItems }),
    });
  } catch (err) {
    console.error('Checkout error:', err.message);
    res.status(500).json({ message: 'Checkout failed' });
  }
};

// GET /api/orders/mine — order history for logged-in users
exports.myOrders = async (req, res) => {
  try {
    const orders = await Order.findAll({
      where: { userId: req.user.id },
      include: [{ model: OrderItem, as: 'items' }],
      order: [['createdAt', 'DESC']],
    });
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load orders' });
  }
};

// GET /api/orders/:id — one order with its items
exports.getOrder = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [{ model: OrderItem, as: 'items' }],
    });
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    res.json({ order });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load order' });
  }
};

// PUT /api/orders/:id/cancel — cancel an unpaid order (restores stock)
exports.cancelOrder = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [{ model: OrderItem, as: 'items' }],
    });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.status !== 'pending') {
      return res.status(409).json({ message: 'Only unpaid orders can be cancelled here' });
    }

    await sequelize.transaction(async (t) => {
      for (const item of order.items) {
        const product = await Product.findByPk(item.productId, { transaction: t });
        if (product) {
          await product.increment({ stock: item.quantity }, { transaction: t });
        }
      }
      await order.update({ status: 'cancelled' }, { transaction: t });
    });

    res.json({ message: 'Order cancelled and stock restored' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to cancel order' });
  }
};
