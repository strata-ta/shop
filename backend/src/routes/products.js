const express = require('express');
const router = express.Router();
const {
  listProducts,
  getProduct,
  getRelated,
  createProduct,
  updateProduct,
  deleteProduct,
  listCategories,
} = require('../controllers/productController');
const { authenticate, requireAdmin } = require('../middleware/auth');

// Public routes
router.get('/', listProducts);
router.get('/meta/categories', listCategories);
router.get('/:id', getProduct);
router.get('/:id/related', getRelated);

// Admin-only routes
router.post('/', authenticate, requireAdmin, createProduct);
router.put('/:id', authenticate, requireAdmin, updateProduct);
router.delete('/:id', authenticate, requireAdmin, deleteProduct);

module.exports = router;
