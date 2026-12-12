require('dotenv').config();
const { sequelize } = require('./database');
const { Product } = require('../models/sql');

const sampleProducts = [
  {
    name: 'Wireless Headphones',
    description: 'Over-ear wireless headphones with active noise cancellation and 30-hour battery life.',
    price: 89.99,
    stock: 25,
    category: 'electronics',
    imageUrl: 'https://placehold.co/400x300?text=Wireless+Headphones',
  },
  {
    name: 'Mechanical Keyboard',
    description: 'Compact 75% mechanical keyboard with hot-swappable switches and RGB backlighting.',
    price: 129.99,
    stock: 15,
    category: 'electronics',
    imageUrl: 'https://placehold.co/400x300?text=Mechanical+Keyboard',
  },
  {
    name: 'Cotton T-Shirt',
    description: 'Soft 100% cotton t-shirt, available in a classic fit. Pre-shrunk fabric.',
    price: 19.99,
    stock: 100,
    category: 'clothing',
    imageUrl: 'https://placehold.co/400x300?text=Cotton+T-Shirt',
  },
  {
    name: 'Denim Jacket',
    description: 'Classic washed denim jacket with button closure and two chest pockets.',
    price: 79.99,
    stock: 30,
    category: 'clothing',
    imageUrl: 'https://placehold.co/400x300?text=Denim+Jacket',
  },
  {
    name: 'Ceramic Coffee Mug',
    description: '350ml handmade ceramic mug with a matte glaze finish. Dishwasher safe.',
    price: 14.99,
    stock: 60,
    category: 'home',
    imageUrl: 'https://placehold.co/400x300?text=Coffee+Mug',
  },
  {
    name: 'Desk Lamp',
    description: 'Adjustable LED desk lamp with three color temperatures and USB charging port.',
    price: 34.99,
    stock: 40,
    category: 'home',
    imageUrl: 'https://placehold.co/400x300?text=Desk+Lamp',
  },
];

const seed = async () => {
  try {
    const count = await Product.count();
    if (count > 0) {
      console.log(`Products table already has ${count} rows — skipping seed`);
      process.exit(0);
    }
    await Product.bulkCreate(sampleProducts);
    console.log(`Seeded ${sampleProducts.length} products`);
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exit(1);
  }
};

seed();
