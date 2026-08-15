const Store = require("../models/Store");
const Product = require("../models/Product");
const Order = require("../models/Order");

// @route GET /api/sellers/analytics
const getAnalytics = async (req, res, next) => {
  try {
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) return res.status(400).json({ success: false, message: "No store found" });

    const products = await Product.find({ store: store._id });
    const productIds = products.map((p) => p._id);

    const orders = await Order.find({ "items.store": store._id });

    let revenue = 0;
    let unitsSold = 0;
    const productSales = {};

    for (const order of orders) {
      for (const item of order.items) {
        if (String(item.store) !== String(store._id)) continue;
        if (["CANCELLED", "REFUNDED"].includes(item.itemStatus)) continue;
        revenue += item.price * item.quantity;
        unitsSold += item.quantity;
        productSales[item.title] = (productSales[item.title] || 0) + item.quantity;
      }
    }

    const topProducts = Object.entries(productSales)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([title, qty]) => ({ title, qty }));

    // Daily sales for last 14 days
    const dailySales = {};
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 14);
    for (const order of orders) {
      if (order.createdAt < cutoff) continue;
      const day = order.createdAt.toISOString().split("T")[0];
      const orderRevenue = order.items
        .filter((i) => String(i.store) === String(store._id))
        .reduce((sum, i) => sum + i.price * i.quantity, 0);
      dailySales[day] = (dailySales[day] || 0) + orderRevenue;
    }

    res.status(200).json({
      success: true,
      data: {
        totalRevenue: revenue,
        totalOrders: orders.length,
        totalProducts: products.length,
        unitsSold,
        avgRating: store.rating,
        topProducts,
        dailySales,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAnalytics };
