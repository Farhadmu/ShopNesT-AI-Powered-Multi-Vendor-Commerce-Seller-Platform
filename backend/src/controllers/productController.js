const slugify = require("slugify");
const Product = require("../models/Product");
const Store = require("../models/Store");

// @route GET /api/products
// Supports: search (q), category, minPrice, maxPrice, brand, rating, sort, page, limit
const getProducts = async (req, res, next) => {
  try {
    const {
      q,
      category,
      store,
      minPrice,
      maxPrice,
      brand,
      rating,
      sort,
      page = 1,
      limit = 20,
    } = req.query;

    const filter = { isActive: true, status: "APPROVED" };

    if (q) filter.$text = { $search: q };
    if (category) filter.category = category;
    if (store) filter.store = store;
    if (brand) filter.brand = brand;
    if (rating) filter.rating = { $gte: Number(rating) };
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    let sortOption = { createdAt: -1 };
    if (sort === "price_asc") sortOption = { price: 1 };
    if (sort === "price_desc") sortOption = { price: -1 };
    if (sort === "rating") sortOption = { rating: -1 };
    if (sort === "bestselling") sortOption = { salesCount: -1 };

    const skip = (Number(page) - 1) * Number(limit);

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("store", "name slug rating")
        .populate("category", "name slug")
        .sort(sortOption)
        .skip(skip)
        .limit(Number(limit)),
      Product.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: products,
      pagination: { total, page: Number(page), pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/products/:slug
const getProductBySlug = async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug })
      .populate("store", "name slug logo rating followerCount")
      .populate("category", "name slug");

    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    product.viewCount += 1;
    await product.save();

    // related products — same category
    const related = await Product.find({
      category: product.category,
      _id: { $ne: product._id },
      isActive: true,
      status: "APPROVED",
    }).limit(8);

    res.status(200).json({ success: true, data: product, related });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/products  (Seller only)
const createProduct = async (req, res, next) => {
  try {
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) return res.status(400).json({ success: false, message: "Create a store first" });

    const { title } = req.body;
    if (!title) return res.status(400).json({ success: false, message: "Title is required" });

    const slug = `${slugify(title, { lower: true, strict: true })}-${Date.now().toString(36)}`;

    const product = await Product.create({
      ...req.body,
      store: store._id,
      slug,
      status: "PENDING", // requires admin moderation per SRS §32
    });

    res.status(201).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/products/:id (Seller — own product only)
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    const store = await Store.findOne({ owner: req.user._id });
    if (!store || String(product.store) !== String(store._id)) {
      return res.status(403).json({ success: false, message: "Not your product" });
    }

    Object.assign(product, req.body);
    // Any edit re-triggers moderation
    product.status = "PENDING";
    await product.save();

    res.status(200).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

// @route DELETE /api/products/:id (Seller — own product only)
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    const store = await Store.findOne({ owner: req.user._id });
    if (!store || String(product.store) !== String(store._id)) {
      return res.status(403).json({ success: false, message: "Not your product" });
    }

    await product.deleteOne();
    res.status(200).json({ success: true, message: "Product deleted" });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/products/seller/mine (Seller only)
const getMyProducts = async (req, res, next) => {
  try {
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) return res.status(200).json({ success: true, data: [] });

    const products = await Product.find({ store: store._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  getMyProducts,
};
