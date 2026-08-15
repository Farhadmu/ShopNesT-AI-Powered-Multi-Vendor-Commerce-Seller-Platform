const Coupon = require("../models/Coupon");
const Store = require("../models/Store");

// @route POST /api/coupons (Seller/Admin)
const createCoupon = async (req, res, next) => {
  try {
    let storeId = null;
    if (req.user.role === "SELLER") {
      const store = await Store.findOne({ owner: req.user._id });
      if (!store) return res.status(400).json({ success: false, message: "Create a store first" });
      storeId = store._id;
    }

    const coupon = await Coupon.create({ ...req.body, store: storeId });
    res.status(201).json({ success: true, data: coupon });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/coupons/validate/:code
const validateCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findOne({ code: req.params.code.toUpperCase(), isActive: true });
    if (!coupon) return res.status(404).json({ success: false, message: "Invalid coupon" });
    if (coupon.expiresAt < new Date()) {
      return res.status(400).json({ success: false, message: "Coupon expired" });
    }
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({ success: false, message: "Coupon usage limit reached" });
    }
    res.status(200).json({ success: true, data: coupon });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/coupons/mine (Seller)
const getMyCoupons = async (req, res, next) => {
  try {
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) return res.status(200).json({ success: true, data: [] });
    const coupons = await Coupon.find({ store: store._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: coupons });
  } catch (err) {
    next(err);
  }
};

// @route DELETE /api/coupons/:id
const deleteCoupon = async (req, res, next) => {
  try {
    await Coupon.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: "Coupon deleted" });
  } catch (err) {
    next(err);
  }
};

module.exports = { createCoupon, validateCoupon, getMyCoupons, deleteCoupon };
