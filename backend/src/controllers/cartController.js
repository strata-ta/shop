const CartSession = require('../models/nosql/CartSession');
const { Product } = require('../models/sql');

// One cart per visitor: keyed by user ID when logged in,
// by the guest session cookie otherwise.
const cartKey = (req) => (req.user ? req.user.id : req.sessionId);

// Get the visitor's cart, creating an empty one on demand
const getCart = async (key) =>
  CartSession.findOneAndUpdate(
    { sessionId: key },
    { $setOnInsert: { items: [] } },
    { upsert: true, new: true }
  );

// GET /api/cart
exports.getCart = async (req, res) => {
  try {
    const cart = await getCart(cartKey(req));
    res.json({ items: cart.items });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load cart' });
  }
};

// POST /api/cart/items — add a product (or increase its quantity)
exports.addItem = async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;

    const product = await Product.findByPk(productId);
    if (!product || !product.isActive) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const cart = await getCart(cartKey(req));
    const existing = cart.items.find((i) => i.productId === productId);

    if (existing) {
      existing.quantity += quantity;
    } else {
      cart.items.push({
        productId,
        name: product.name,
        price: Number(product.price),
        imageUrl: product.imageUrl || '',
        quantity,
      });
    }

    await cart.save();
    res.status(201).json({ items: cart.items });
  } catch (err) {
    res.status(500).json({ message: 'Failed to add item to cart' });
  }
};

// PUT /api/cart/items/:productId — set an exact quantity
exports.updateItem = async (req, res) => {
  try {
    const { quantity } = req.body;

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: 'Quantity must be at least 1' });
    }

    const cart = await getCart(cartKey(req));
    const item = cart.items.find((i) => i.productId === req.params.productId);

    if (!item) {
      return res.status(404).json({ message: 'Item not in cart' });
    }

    item.quantity = quantity;
    await cart.save();
    res.json({ items: cart.items });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update cart' });
  }
};

// DELETE /api/cart/items/:productId — remove one item
exports.removeItem = async (req, res) => {
  try {
    const cart = await getCart(cartKey(req));
    cart.items = cart.items.filter((i) => i.productId !== req.params.productId);
    await cart.save();
    res.json({ items: cart.items });
  } catch (err) {
    res.status(500).json({ message: 'Failed to remove item' });
  }
};

// DELETE /api/cart — empty the whole cart
exports.clearCart = async (req, res) => {
  try {
    await CartSession.findOneAndDelete({ sessionId: cartKey(req) });
    res.json({ items: [] });
  } catch (err) {
    res.status(500).json({ message: 'Failed to clear cart' });
  }
};
