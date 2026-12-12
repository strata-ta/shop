require('dotenv').config();
const { sequelize } = require('./database');

// Import all SQL models so Sequelize knows about them
require('../models/sql/index');

const sync = async () => {
  try {
    // alter: true updates existing tables to match models without dropping data
    // Use force: true only to wipe and recreate everything from scratch (dev only)
    await sequelize.sync({ alter: true });
    console.log('All PostgreSQL tables synced');
    process.exit(0);
  } catch (error) {
    console.error('Sync failed:', error.message);
    process.exit(1);
  }
};

sync();
