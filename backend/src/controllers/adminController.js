const User = require("../models/User");
const Store = require("../models/Store");
const Product = require("../models/Product");
const Order = require("../models/Order");
const Review = require("../models/Review");
const ReturnRequest = require("../models/ReturnRequest");

// @route GET /api/admin/dashboard
const getDashboardStats = async (req, res, next) => {
  try {
    const [totalUsers, totalSellers, totalProducts, totalOrders, pendingSellers, reportedProducts, refundRequests] =
      await Promise.all([
        User.countDocuments({ role: "CUSTOMER" }),
        User.countDocuments({ role: "SELLER" }),
        Product.countDocuments(),
        Order.countDocuments(),
        Store.countDocuments({ verificationStatus: "PENDING" }),
        Product.countDocuments({ status: "PENDING" }),
        ReturnRequest.countDocuments({ status: "REQUESTED" }),
      ]);

    const revenueAgg = await Order.aggregate([
      { $match: { paymentStatus: "PAID" } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalSellers,
        totalProducts,
        totalOrders,
        totalRevenue: revenueAgg[0]?.total || 0,
        pendingSellers,
        reportedProducts,
        refundRequests,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/admin/users
const getUsers = async (req, res, next) => {
  try {
    const { role, q, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (q) filter.$or = [{ name: new RegExp(q, "i") }, { email: new RegExp(q, "i") }];

    const skip = (Number(page) - 1) * Number(limit);
    const [users, total] = await Promise.all([
      User.find(filter).select("-password").skip(skip).limit(Number(limit)),
      User.countDocuments(filter),
    ]);

    res.status(200).json({ success: true, data: users, pagination: { total, page: Number(page) } });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/admin/users/:id/status
const updateUserStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["ACTIVE", "SUSPENDED"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { status }, { new: true }).select("-password");
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/admin/sellers
const getSellerApplications = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.verificationStatus = status;
    const stores = await Store.find(filter).populate("owner", "name email").sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: stores });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/admin/sellers/:id/status
const updateSellerStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["PENDING", "APPROVED", "REJECTED", "SUSPENDED"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }
    const store = await Store.findByIdAndUpdate(req.params.id, { verificationStatus: status }, { new: true });
    res.status(200).json({ success: true, data: store });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/admin/products
const getProductsForModeration = async (req, res, next) => {
  try {
    const { status = "PENDING" } = req.query;
    const products = await Product.find({ status }).populate("store", "name slug");
    res.status(200).json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/admin/products/:id/status
const updateProductStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["PENDING", "APPROVED", "REJECTED"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }
    const product = await Product.findByIdAndUpdate(req.params.id, { status }, { new: true });
    res.status(200).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/admin/orders
const getAllOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    const skip = (Number(page) - 1) * Number(limit);
    const [orders, total] = await Promise.all([
      Order.find(filter).populate("user", "name email").sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Order.countDocuments(filter),
    ]);
    res.status(200).json({ success: true, data: orders, pagination: { total, page: Number(page) } });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/admin/reviews/reported
const getReportedReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ reported: true }).populate("user", "name").populate("product", "title");
    res.status(200).json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/admin/reviews/:id/moderate
const moderateReview = async (req, res, next) => {
  try {
    const { status } = req.body; // VISIBLE | HIDDEN
    const review = await Review.findByIdAndUpdate(req.params.id, { status, reported: false }, { new: true });
    res.status(200).json({ success: true, data: review });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDashboardStats,
  getUsers,
  updateUserStatus,
  getSellerApplications,
  updateSellerStatus,
  getProductsForModeration,
  updateProductStatus,
  getAllOrders,
  getReportedReviews,
  moderateReview,
};
