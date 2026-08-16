const prisma = require("../lib/prisma");

// @route GET /api/sellers/analytics
const getAnalytics = async (req, res, next) => {
  try {
    const store = await prisma.store.findUnique({ where: { ownerId: req.user.id } });
    if (!store) return res.status(400).json({ success: false, message: "No store found" });

    const [totalProducts, orders] = await Promise.all([
      prisma.product.count({ where: { storeId: store.id } }),
      prisma.order.findMany({
        where: { items: { some: { storeId: store.id } } },
        include: { items: { where: { storeId: store.id } } },
      }),
    ]);

    let revenue = 0;
    let unitsSold = 0;
    const productSales = {};

    for (const order of orders) {
      for (const item of order.items) {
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
      const orderRevenue = order.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
      dailySales[day] = (dailySales[day] || 0) + orderRevenue;
    }

    res.status(200).json({
      success: true,
      data: {
        totalRevenue: revenue,
        totalOrders: orders.length,
        totalProducts,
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
