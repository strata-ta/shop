const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    // References the PostgreSQL product UUID as a string
    productId: {
      type: String,
      required: true,
      index: true,
    },
    // References the PostgreSQL user UUID — null if guest review
    userId: {
      type: String,
      default: null,
    },
    authorName: {
      type: String,
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    title: {
      type: String,
      default: '',
    },
    body: {
      type: String,
      required: true,
    },
    // Optional extra fields — this is where NoSQL flexibility shines
    // Different product categories can add their own fields
    attributes: {
      type: Map,
      of: String,
      default: {},
      // Examples: { "fit": "true to size", "color": "accurate" }
    },
    helpfulVotes: {
      type: Number,
      default: 0,
    },
    isVerifiedPurchase: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Review', reviewSchema);
