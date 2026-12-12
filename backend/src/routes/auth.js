const express = require('express');
const router = express.Router();
const { register, login, forgotPassword, resetPassword, me } = require('../controllers/authController');
const { authenticate, requireAuth } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', authenticate, requireAuth, me);

module.exports = router;
