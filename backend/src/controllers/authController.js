const { User } = require('../models/sql');
const CartSession = require('../models/nosql/CartSession');
const {
  hashPassword,
  comparePasswords,
  signToken,
  newResetToken,
} = require('../services/authService');
const { sendEmail } = require('../services/emailService');
const { welcome, passwordReset } = require('../services/emailTemplates');

// POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const hashed = await hashPassword(password);
    const user = await User.create({
      firstName,
      lastName,
      email,
      password: hashed,
      role: 'customer',
    });

    // If the visitor had a guest cart, merge it into their account
    try {
      if (req.sessionId) {
        const guestCart = await CartSession.findOne({ sessionId: req.sessionId });
        if (guestCart) {
          guestCart.sessionId = user.id;
          await guestCart.save();
        }
      }
    } catch (e) {
      console.warn('Cart merge skipped (MongoDB unavailable)');
    }

    const token = signToken(user);
    res.status(201).json({
      token,
      user: { id: user.id, firstName: user.firstName, email: user.email, role: user.role },
    });

    // Welcome email — drafted locally until SES credentials are configured
    await sendEmail({
      to: user.email,
      subject: 'Welcome to Shop',
      html: welcome({ firstName: user.firstName }),
    });
  } catch (err) {
    res.status(500).json({ message: 'Registration failed' });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user || !user.password) {
      // Same message for both cases so we don't reveal which emails exist
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const match = await comparePasswords(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Merge guest cart into the user's cart on login
    try {
      if (req.sessionId && req.sessionId !== user.id) {
        const guestCart = await CartSession.findOne({ sessionId: req.sessionId });
        if (guestCart && guestCart.items.length > 0) {
          const userCart = await CartSession.findOneAndUpdate(
            { sessionId: user.id },
            { $setOnInsert: { items: [] } },
            { upsert: true, new: true }
          );

          for (const guestItem of guestCart.items) {
            const existing = userCart.items.find((i) => i.productId === guestItem.productId);
            if (existing) {
              existing.quantity += guestItem.quantity;
            } else {
              userCart.items.push(guestItem);
            }
          }
          await userCart.save();
          await guestCart.deleteOne();
        }
      }
    } catch (e) {
      console.warn('Cart merge skipped (MongoDB unavailable)');
    }

    const token = signToken(user);
    res.json({
      token,
      user: { id: user.id, firstName: user.firstName, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: 'Login failed' });
  }
};

// POST /api/auth/forgot-password
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ where: { email } });

    // Always respond the same way whether or not the account exists
    if (user) {
      const { token, expires } = newResetToken();
      user.resetPasswordToken = token;
      user.resetPasswordExpires = expires;
      await user.save();

      // Reset email — drafted locally until SES credentials are configured
      const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
      await sendEmail({
        to: user.email,
        subject: 'Reset your Shop password',
        html: passwordReset({ firstName: user.firstName, resetUrl }),
      });
    }

    res.json({ message: 'If that email exists, a reset link has been sent' });
  } catch (err) {
    res.status(500).json({ message: 'Request failed' });
  }
};

// POST /api/auth/reset-password
exports.resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password || password.length < 8) {
      return res.status(400).json({ message: 'Token and a new password of 8+ characters are required' });
    }

    const user = await User.findOne({ where: { resetPasswordToken: token } });
    if (!user || user.resetPasswordExpires < new Date()) {
      return res.status(400).json({ message: 'Reset link is invalid or has expired' });
    }

    user.password = await hashPassword(password);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    res.json({ message: 'Password updated. You can now log in.' });
  } catch (err) {
    res.status(500).json({ message: 'Reset failed' });
  }
};

// GET /api/auth/me — returns the currently authenticated user
exports.me = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authenticated' });
  }
  res.json({
    user: {
      id: req.user.id,
      firstName: req.user.firstName,
      lastName: req.user.lastName,
      email: req.user.email,
      role: req.user.role,
    },
  });
};
