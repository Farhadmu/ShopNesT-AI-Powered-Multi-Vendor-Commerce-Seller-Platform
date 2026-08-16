const slugify = require("slugify");
const crypto = require("crypto");
const prisma = require("../lib/prisma");

// Variants are stored as a Json array (see prisma/schema.prisma). Make sure
// every variant has a stable id so cart/order items can reference it by
// variantId, the same way the old Mongoose sub-document _id worked.
const withVariantIds = (variants) =>
  Array.isArray(variants) ? variants.map((v) => ({ id: v.id || crypto.randomUUID(), ...v })) : variants;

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

    const where = { isActive: true, status: "APPROVED" };

    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { brand: { contains: q, mode: "insensitive" } },
        { tags: { has: q } },
      ];
    }
    if (category) where.categoryId = category;
    if (store) where.storeId = store;
    if (brand) where.brand = brand;
    if (rating) where.rating = { gte: Number(rating) };
    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = Number(minPrice);
      if (maxPrice) where.price.lte = Number(maxPrice);
    }

    let orderBy = { createdAt: "desc" };
    if (sort === "price_asc") orderBy = { price: "asc" };
    if (sort === "price_desc") orderBy = { price: "desc" };
    if (sort === "rating") orderBy = { rating: "desc" };
    if (sort === "bestselling") orderBy = { salesCount: "desc" };

    const skip = (Number(page) - 1) * Number(limit);

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          store: { select: { name: true, slug: true, rating: true } },
          category: { select: { name: true, slug: true } },
        },
        orderBy,
        skip,
        take: Number(limit),
      }),
      prisma.product.count({ where }),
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
    const product = await prisma.product.findUnique({
      where: { slug: req.params.slug },
      include: {
        store: { select: { name: true, slug: true, logo: true, rating: true, followerCount: true } },
        category: { select: { name: true, slug: true } },
      },
    });

    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    await prisma.product.update({ where: { id: product.id }, data: { viewCount: { increment: 1 } } });

    // related products — same category
    const related = await prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        isActive: true,
        status: "APPROVED",
      },
      take: 8,
    });

    res.status(200).json({ success: true, data: product, related });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/products  (Seller only)
const createProduct = async (req, res, next) => {
  try {
    const store = await prisma.store.findUnique({ where: { ownerId: req.user.id } });
    if (!store) return res.status(400).json({ success: false, message: "Create a store first" });

    const { title, categoryId, category, ...rest } = req.body;
    if (!title) return res.status(400).json({ success: false, message: "Title is required" });

    const slug = `${slugify(title, { lower: true, strict: true })}-${Date.now().toString(36)}`;

    const product = await prisma.product.create({
      data: {
        ...rest,
        variants: withVariantIds(rest.variants) || [],
        title,
        slug,
        storeId: store.id,
        categoryId: categoryId || category || null,
        status: "PENDING", // requires admin moderation per SRS §32
      },
    });

    res.status(201).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/products/:id (Seller — own product only)
const updateProduct = async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    const store = await prisma.store.findUnique({ where: { ownerId: req.user.id } });
    if (!store || product.storeId !== store.id) {
      return res.status(403).json({ success: false, message: "Not your product" });
    }

    const { id, storeId, category, categoryId, ...rest } = req.body;

    const updated = await prisma.product.update({
      where: { id: product.id },
      data: {
        ...rest,
        ...(rest.variants !== undefined ? { variants: withVariantIds(rest.variants) } : {}),
        ...(categoryId !== undefined || category !== undefined ? { categoryId: categoryId || category || null } : {}),
        // Any edit re-triggers moderation
        status: "PENDING",
      },
    });

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

// @route DELETE /api/products/:id (Seller — own product only)
const deleteProduct = async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    const store = await prisma.store.findUnique({ where: { ownerId: req.user.id } });
    if (!store || product.storeId !== store.id) {
      return res.status(403).json({ success: false, message: "Not your product" });
    }

    await prisma.product.delete({ where: { id: product.id } });
    res.status(200).json({ success: true, message: "Product deleted" });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/products/seller/mine (Seller only)
const getMyProducts = async (req, res, next) => {
  try {
    const store = await prisma.store.findUnique({ where: { ownerId: req.user.id } });
    if (!store) return res.status(200).json({ success: true, data: [] });

    const products = await prisma.product.findMany({
      where: { storeId: store.id },
      orderBy: { createdAt: "desc" },
    });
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
