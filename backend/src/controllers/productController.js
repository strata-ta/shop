const { Product } = require('../models/sql');
const Review = require('../models/nosql/Review');

// GET /api/products?category=&search=&page=&limit=
exports.listProducts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const offset = (page - 1) * limit;

    const where = { isActive: true };

    // Optional filters
    if (req.query.category) {
      where.category = req.query.category;
    }
    if (req.query.search) {
      where.name = { [require('sequelize').Op.iLike]: `%${req.query.search}%` };
    }

    const { rows, count } = await Product.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    });

    res.json({
      products: rows,
      total: count,
      page,
      totalPages: Math.ceil(count / limit),
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch products' });
  }
};

// GET /api/products/:id — product details plus its reviews from MongoDB
exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);

    if (!product || !product.isActive) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Reviews live in MongoDB — this is the SQL + NoSQL join point
    let reviews = [];
    let averageRating = null;
    try {
      reviews = await Review.find({ productId: product.id }).sort({ createdAt: -1 }).limit(50);
      if (reviews.length > 0) {
        const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
        averageRating = Math.round((sum / reviews.length) * 10) / 10;
      }
    } catch (e) {
      console.warn('Reviews unavailable (MongoDB offline)');
    }

    res.json({ product, reviews, averageRating });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch product' });
  }
};

// GET /api/products/:id/related — simple same-category suggestions
exports.getRelated = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const related = await Product.findAll({
      where: { isActive: true, category: product.category },
      limit: 5,
    });

    res.json({ related: related.filter((p) => p.id !== product.id) });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch related products' });
  }
};

// POST /api/products — admin only
exports.createProduct = async (req, res) => {
  try {
    const { name, description, price, stock, imageUrl, category } = req.body;

    if (!name || !description || price == null) {
      return res.status(400).json({ message: 'Name, description and price are required' });
    }

    const product = await Product.create({ name, description, price, stock, imageUrl, category });
    res.status(201).json({ product });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create product' });
  }
};

// PUT /api/products/:id — admin only
exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const { name, description, price, stock, imageUrl, category, isActive } = req.body;
    await product.update({ name, description, price, stock, imageUrl, category, isActive });

    res.json({ product });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update product' });
  }
};

// DELETE /api/products/:id — soft delete (sets isActive=false), admin only
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    await product.update({ isActive: false });
    res.json({ message: 'Product deactivated' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete product' });
  }
};

// GET /api/products/meta/categories — distinct categories for filter dropdowns
exports.listCategories = async (req, res) => {
  try {
    const categories = await Product.findAll({
      attributes: ['category'],
      group: ['category'],
      where: { isActive: true },
    });
    res.json({ categories: categories.map((c) => c.category).filter(Boolean) });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch categories' });
  }
};
