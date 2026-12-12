const express = require('express');
const router = express.Router();
const {
  stats,
  adminListProducts,
  adminListOrders,
  updateOrderStatus,
  adminListUsers,
  adminListStaff,
  adminCreateUser,
  adminDeleteUser,
  adminUpdateUserRole,
} = require('../controllers/adminController');
const { authenticate, requireAdmin } = require('../middleware/auth');

// Every route in this file requires an authenticated admin
router.use(authenticate, requireAdmin);

router.get('/stats', stats);
router.get('/products', adminListProducts);
router.get('/orders', adminListOrders);
router.put('/orders/:id/status', updateOrderStatus);
router.get('/users', adminListUsers);
router.get('/staff', adminListStaff);
router.post('/users', adminCreateUser);
router.delete('/users/:id', adminDeleteUser);
router.put('/users/:id/role', adminUpdateUserRole);

module.exports = router;
