require('dotenv').config();
const { User } = require('../models/sql');
const { hashPassword } = require('../services/authService');

// Usage:
//   npm run create-admin -- admin@example.com AdminPass123
// Creates the account if missing, or promotes an existing one to admin.
const createAdmin = async () => {
  try {
    const email = process.argv[2] || 'admin@shop.local';
    const password = process.argv[3] || 'Admin12345';

    const existing = await User.findOne({ where: { email } });

    if (existing) {
      await existing.update({ role: 'admin' });
      console.log(`Promoted existing user ${email} to admin`);
      process.exit(0);
    }

    await User.create({
      firstName: 'Store',
      lastName: 'Admin',
      email,
      password: await hashPassword(password),
      role: 'admin',
      isVerified: true,
    });

    console.log(`Admin created: ${email} / ${password}`);
    process.exit(0);
  } catch (error) {
    console.error('Failed:', error.message);
    process.exit(1);
  }
};

createAdmin();
