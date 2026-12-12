const express = require('express');
const router = express.Router();
const {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
} = require('../controllers/cartController');
const { authenticate } = require('../middleware/auth');

// Optional auth: attaches req.user when a valid token is present,
// leaves it null for guests so the session cookie key is used instead.
router.use(authenticate);

router.get('/', getCart);
router.post('/items', addItem);
router.put('/items/:productId', updateItem);
router.delete('/items/:productId', removeItem);
router.delete('/', clearCart);

module.exports = router;
