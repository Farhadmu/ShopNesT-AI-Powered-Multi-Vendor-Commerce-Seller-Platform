const slugify = require("slugify");
const Store = require("../models/Store");
const Product = require("../models/Product");
const User = require("../models/User");

// @route POST /api/stores (Seller only, one store per seller)
const createStore = async (req, res, next) => {
  try {
    const existing = await Store.findOne({ owner: req.user._id });
    if (existing) return res.status(400).json({ success: false, message: "You already have a store" });

    const { name, description, businessInfo } = req.body;
    if (!name) return res.status(400).json({ success: false, message: "Store name is required" });

    const slug = slugify(name, { lower: true, strict: true });

    const store = await Store.create({
      owner: req.user._id,
      name,
      slug,
      description,
      businessInfo,
      verificationStatus: "PENDING",
    });

    res.status(201).json({ success: true, data: store });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/stores/:slug — public storefront
const getStoreBySlug = async (req, res, next) => {
  try {
    const store = await Store.findOne({ slug: req.params.slug });
    if (!store) return res.status(404).json({ success: false, message: "Store not found" });

    const products = await Product.find({ store: store._id, isActive: true, status: "APPROVED" });

    res.status(200).json({ success: true, data: store, products });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/stores/me — seller's own store
const getMyStore = async (req, res, next) => {
  try {
    const store = await Store.findOne({ owner: req.user._id });
    res.status(200).json({ success: true, data: store });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/stores/me
const updateMyStore = async (req, res, next) => {
  try {
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) return res.status(404).json({ success: false, message: "Store not found" });

    Object.assign(store, req.body);
    await store.save();

    res.status(200).json({ success: true, data: store });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/stores/:id/follow (Customer)
const followStore = async (req, res, next) => {
  try {
    const store = await Store.findById(req.params.id);
    if (!store) return res.status(404).json({ success: false, message: "Store not found" });

    const user = await User.findById(req.user._id);
    const idx = user.followingSellers.findIndex((s) => String(s) === String(store._id));

    if (idx > -1) {
      user.followingSellers.splice(idx, 1);
      store.followerCount = Math.max(0, store.followerCount - 1);
    } else {
      user.followingSellers.push(store._id);
      store.followerCount += 1;
    }

    await user.save();
    await store.save();

    res.status(200).json({ success: true, following: idx === -1 });
  } catch (err) {
    next(err);
  }
};

module.exports = { createStore, getStoreBySlug, getMyStore, updateMyStore, followStore };
