const slugify = require("slugify");
const prisma = require("../lib/prisma");

// @route POST /api/stores (Seller only, one store per seller)
const createStore = async (req, res, next) => {
  try {
    const existing = await prisma.store.findUnique({ where: { ownerId: req.user.id } });
    if (existing) return res.status(400).json({ success: false, message: "You already have a store" });

    const { name, description, businessInfo } = req.body;
    if (!name) return res.status(400).json({ success: false, message: "Store name is required" });

    const slug = slugify(name, { lower: true, strict: true });

    const store = await prisma.store.create({
      data: {
        ownerId: req.user.id,
        name,
        slug,
        description: description || "",
        businessInfo: businessInfo || {},
        verificationStatus: "PENDING",
      },
    });

    res.status(201).json({ success: true, data: store });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/stores/:slug — public storefront
const getStoreBySlug = async (req, res, next) => {
  try {
    const store = await prisma.store.findUnique({ where: { slug: req.params.slug } });
    if (!store) return res.status(404).json({ success: false, message: "Store not found" });

    const products = await prisma.product.findMany({
      where: { storeId: store.id, isActive: true, status: "APPROVED" },
    });

    res.status(200).json({ success: true, data: store, products });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/stores/me — seller's own store
const getMyStore = async (req, res, next) => {
  try {
    const store = await prisma.store.findUnique({ where: { ownerId: req.user.id } });
    res.status(200).json({ success: true, data: store });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/stores/me
const updateMyStore = async (req, res, next) => {
  try {
    const store = await prisma.store.findUnique({ where: { ownerId: req.user.id } });
    if (!store) return res.status(404).json({ success: false, message: "Store not found" });

    const { id, ownerId, slug, ...rest } = req.body;
    const updated = await prisma.store.update({ where: { id: store.id }, data: rest });

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/stores/:id/follow (Customer)
const followStore = async (req, res, next) => {
  try {
    const store = await prisma.store.findUnique({ where: { id: req.params.id } });
    if (!store) return res.status(404).json({ success: false, message: "Store not found" });

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { followingStores: { where: { id: store.id } } },
    });
    const isFollowing = user.followingStores.length > 0;

    if (isFollowing) {
      await prisma.store.update({
        where: { id: store.id },
        data: {
          followers: { disconnect: { id: req.user.id } },
          followerCount: { decrement: 1 },
        },
      });
    } else {
      await prisma.store.update({
        where: { id: store.id },
        data: {
          followers: { connect: { id: req.user.id } },
          followerCount: { increment: 1 },
        },
      });
    }

    res.status(200).json({ success: true, following: !isFollowing });
  } catch (err) {
    next(err);
  }
};

module.exports = { createStore, getStoreBySlug, getMyStore, updateMyStore, followStore };
