const prisma = require("../lib/prisma");

// @route POST /api/coupons (Seller/Admin)
const createCoupon = async (req, res, next) => {
  try {
    let storeId = null;
    if (req.user.role === "SELLER") {
      const store = await prisma.store.findUnique({ where: { ownerId: req.user.id } });
      if (!store) return res.status(400).json({ success: false, message: "Create a store first" });
      storeId = store.id;
    }

    const { code, type, value, minPurchase, maxDiscount, category, categoryId, product, productId, firstOrderOnly, usageLimit, startsAt, expiresAt } = req.body;

    const coupon = await prisma.coupon.create({
      data: {
        code: code?.toUpperCase(),
        type,
        value,
        minPurchase: minPurchase || 0,
        maxDiscount: maxDiscount ?? null,
        categoryId: categoryId || category || null,
        productId: productId || product || null,
        firstOrderOnly: !!firstOrderOnly,
        usageLimit: usageLimit ?? null,
        startsAt: startsAt ? new Date(startsAt) : undefined,
        expiresAt: new Date(expiresAt),
        storeId,
      },
    });
    res.status(201).json({ success: true, data: coupon });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/coupons/validate/:code
const validateCoupon = async (req, res, next) => {
  try {
    const coupon = await prisma.coupon.findUnique({ where: { code: req.params.code.toUpperCase() } });
    if (!coupon || !coupon.isActive) return res.status(404).json({ success: false, message: "Invalid coupon" });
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
    const store = await prisma.store.findUnique({ where: { ownerId: req.user.id } });
    if (!store) return res.status(200).json({ success: true, data: [] });
    const coupons = await prisma.coupon.findMany({ where: { storeId: store.id }, orderBy: { createdAt: "desc" } });
    res.status(200).json({ success: true, data: coupons });
  } catch (err) {
    next(err);
  }
};

// @route DELETE /api/coupons/:id
const deleteCoupon = async (req, res, next) => {
  try {
    await prisma.coupon.delete({ where: { id: req.params.id } });
    res.status(200).json({ success: true, message: "Coupon deleted" });
  } catch (err) {
    next(err);
  }
};

module.exports = { createCoupon, validateCoupon, getMyCoupons, deleteCoupon };
