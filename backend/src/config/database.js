const { Sequelize } = require('sequelize');
const mongoose = require('mongoose');

// PostgreSQL connection via Sequelize
const sequelize = new Sequelize(
  process.env.PG_DATABASE,
  process.env.PG_USER,
  process.env.PG_PASSWORD,
  {
    host: process.env.PG_HOST,
    port: process.env.PG_PORT,
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  }
);

// MongoDB connection via Mongoose
const connectMongo = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected');
  } catch (error) {
    // Warn instead of exiting — auth and catalog still work without Mongo,
    // only cart/review endpoints require it.
    console.warn('MongoDB unavailable — cart and review features disabled until it connects');
  }
};

// Connect PostgreSQL
const connectPostgres = async () => {
  try {
    await sequelize.authenticate();
    console.log('PostgreSQL connected');
  } catch (error) {
    console.error('PostgreSQL connection error:', error.message);
    process.exit(1);
  }
};

module.exports = { sequelize, connectMongo, connectPostgres };
