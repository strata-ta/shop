const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// Hash a plaintext password for storage
const hashPassword = (plain) => bcrypt.hash(plain, 10);

// Compare a plaintext password against a stored hash
const comparePasswords = (plain, hash) => bcrypt.compare(plain, hash);

// Sign a JWT for a user
const signToken = (user) =>
  jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

// Verify a JWT — throws if invalid or expired
const verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET);

// Generate a random session ID for guests
const newSessionId = () => crypto.randomUUID();

// Generate a password reset token (random string with expiry)
const newResetToken = () => {
  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  return { token, expires };
};

module.exports = {
  hashPassword,
  comparePasswords,
  signToken,
  verifyToken,
  newSessionId,
  newResetToken,
};
