const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  productId: { type: String, required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  imageUrl: { type: String, default: '' },
  quantity: { type: Number, required: true, min: 1 },
});

const cartSessionSchema = new mongoose.Schema(
  {
    // For guests: a UUID generated on first visit and stored in a cookie
    // For logged-in users: their PostgreSQL user ID
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    items: [cartItemSchema],
    // TTL index — MongoDB automatically deletes the cart after 7 days of inactivity
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      index: { expires: 0 },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('CartSession', cartSessionSchema);
