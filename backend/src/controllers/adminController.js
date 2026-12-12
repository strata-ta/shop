const { Order, OrderItem, Product, User, sequelize } = require('../models/sql');
const { Op } = require('sequelize');
const { hashPassword } = require('../services/authService');

// GET /api/admin/stats — dashboard numbers
exports.stats = async (req, res) => {
  try {
    const [totalOrders, paidOrders, pendingOrders, totalProducts, lowStock, totalUsers, revenue] =
      await Promise.all([
        Order.count(),
        Order.count({ where: { status: 'paid' } }),
        Order.count({ where: { status: 'pending' } }),
        Product.count(),
        Product.count({ where: { stock: { [Op.lte]: 5 } } }),
        User.count(),
        Order.sum('totalAmount', { where: { status: 'paid' } }),
      ]);

    res.json({
      totalOrders,
      paidOrders,
      pendingOrders,
      totalProducts,
      lowStock,
      totalUsers,
      revenue: revenue != null ? Number(revenue).toFixed(2) : '0.00',
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load stats' });
  }
};

// GET /api/admin/products — full catalog, including deactivated items
exports.adminListProducts = async (req, res) => {
  try {
    const products = await Product.findAll({ order: [['createdAt', 'DESC']] });
    res.json({ products });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load products' });
  }
};

// GET /api/admin/orders?status=&page= — every order with its items
exports.adminListOrders = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;

    const where = {};
    if (req.query.status) {
      where.status = req.query.status;
    }

    const { rows, count } = await Order.findAndCountAll({
      where,
      include: [{ model: OrderItem, as: 'items' }],
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });

    res.json({ orders: rows, total: count, page, totalPages: Math.ceil(count / limit) });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load orders' });
  }
};

// PUT /api/admin/orders/:id/status — move an order through fulfilment
exports.updateOrderStatus = async (req, res) => {
  try {
    const allowed = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];
    const { status } = req.body;

    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const order = await Order.findByPk(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    await order.update({ status });
    res.json({ order });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update order' });
  }
};

// GET /api/admin/users — customer list for monitoring (admins excluded)
exports.adminListUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'firstName', 'lastName', 'email', 'role', 'createdAt'],
      where: { role: 'customer' },
      order: [['createdAt', 'DESC']],
    });
    res.json({ users });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load users' });
  }
};

// GET /api/admin/staff — accounts with admin rights
exports.adminListStaff = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'firstName', 'lastName', 'email', 'role', 'createdAt'],
      where: { role: 'admin' },
      order: [['createdAt', 'DESC']],
    });
    res.json({ users });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load staff' });
  }
};

// POST /api/admin/users — create a customer or another admin
exports.adminCreateUser = async (req, res) => {
  try {
    const { firstName, lastName, email, password, role } = req.body;

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }
    const safeRole = role === 'admin' ? 'admin' : 'customer';

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const user = await User.create({
      firstName,
      lastName,
      email,
      password: await hashPassword(password),
      role: safeRole,
      isVerified: true,
    });

    res.status(201).json({
      user: { id: user.id, firstName, lastName, email, role: safeRole },
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create user' });
  }
};

// DELETE /api/admin/users/:id — remove a customer or another admin.
// Self-deletion is blocked so the acting admin can't lock themselves out.
// Orders survive: the orders.userId foreign key is ON DELETE SET NULL.
exports.adminDeleteUser = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);

    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.id === req.user.id) {
      return res.status(409).json({ message: 'You cannot delete your own account' });
    }

    await user.destroy();
    res.json({ message: `Deleted ${user.email}` });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete user' });
  }
};

// PUT /api/admin/users/:id/role — promote to admin or demote to customer
exports.adminUpdateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!['customer', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Role must be customer or admin' });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (user.id === req.user.id && role !== 'admin') {
      return res.status(409).json({ message: 'You cannot demote your own account' });
    }

    await user.update({ role });
    res.json({ message: `${user.email} is now ${role}` });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update role' });
  }
};
