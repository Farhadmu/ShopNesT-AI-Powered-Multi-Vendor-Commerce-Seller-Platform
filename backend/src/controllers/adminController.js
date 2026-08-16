const prisma = require("../lib/prisma");

// @route GET /api/admin/dashboard
const getDashboardStats = async (req, res, next) => {
  try {
    const [totalUsers, totalSellers, totalProducts, totalOrders, pendingSellers, reportedProducts, refundRequests, revenueAgg] =
      await Promise.all([
        prisma.user.count({ where: { role: "CUSTOMER" } }),
        prisma.user.count({ where: { role: "SELLER" } }),
        prisma.product.count(),
        prisma.order.count(),
        prisma.store.count({ where: { verificationStatus: "PENDING" } }),
        prisma.product.count({ where: { status: "PENDING" } }),
        prisma.returnRequest.count({ where: { status: "REQUESTED" } }),
        prisma.order.aggregate({ where: { paymentStatus: "PAID" }, _sum: { total: true } }),
      ]);

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalSellers,
        totalProducts,
        totalOrders,
        totalRevenue: revenueAgg._sum.total || 0,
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
    const where = {};
    if (role) where.role = role;
    if (q) where.OR = [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }];

    const skip = (Number(page) - 1) * Number(limit);
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: { id: true, name: true, email: true, role: true, status: true, phone: true, image: true, createdAt: true },
        skip,
        take: Number(limit),
      }),
      prisma.user.count({ where }),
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
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { status },
      select: { id: true, name: true, email: true, role: true, status: true },
    });
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/admin/sellers
const getSellerApplications = async (req, res, next) => {
  try {
    const { status } = req.query;
    const where = status ? { verificationStatus: status } : {};
    const stores = await prisma.store.findMany({
      where,
      include: { owner: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
    });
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
    const store = await prisma.store.update({ where: { id: req.params.id }, data: { verificationStatus: status } });
    res.status(200).json({ success: true, data: store });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/admin/products
const getProductsForModeration = async (req, res, next) => {
  try {
    const { status = "PENDING" } = req.query;
    const products = await prisma.product.findMany({
      where: { status },
      include: { store: { select: { name: true, slug: true } } },
    });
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
    const product = await prisma.product.update({ where: { id: req.params.id }, data: { status } });
    res.status(200).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/admin/orders
const getAllOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const where = status ? { status } : {};
    const skip = (Number(page) - 1) * Number(limit);
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: { user: { select: { name: true, email: true } }, items: true },
        orderBy: { createdAt: "desc" },
        skip,
        take: Number(limit),
      }),
      prisma.order.count({ where }),
    ]);
    res.status(200).json({ success: true, data: orders, pagination: { total, page: Number(page) } });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/admin/reviews/reported
const getReportedReviews = async (req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { reported: true },
      include: { user: { select: { name: true } }, product: { select: { title: true } } },
    });
    res.status(200).json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/admin/reviews/:id/moderate
const moderateReview = async (req, res, next) => {
  try {
    const { status } = req.body; // VISIBLE | HIDDEN
    const review = await prisma.review.update({ where: { id: req.params.id }, data: { status, reported: false } });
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
