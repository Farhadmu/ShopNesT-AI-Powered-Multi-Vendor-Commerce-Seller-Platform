const prisma = require("../lib/prisma");
const { getOrCreateCart } = require("./cartController");

const generateOrderNumber = () => {
  return `SN-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`;
};

const VALID_STATUSES = [
  "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED",
  "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "RETURNED", "REFUNDED",
];

// @route POST /api/orders — checkout
const createOrder = async (req, res, next) => {
  try {
    const { shippingAddress, paymentMethod = "COD" } = req.body;

    if (!shippingAddress?.addressLine || !shippingAddress?.city || !shippingAddress?.phone) {
      return res.status(400).json({ success: false, message: "Complete shipping address is required" });
    }

    const cart = await getOrCreateCart(req.user.id);
    if (!cart.items.length) {
      return res.status(400).json({ success: false, message: "Cart is empty" });
    }

    const order = await prisma.$transaction(async (tx) => {
      let subtotal = 0;
      const orderItemsData = [];

      for (const item of cart.items) {
        const product = item.product;
        if (!product || !product.isActive) {
          throw Object.assign(new Error(`Product unavailable: ${product?.title || item.productId}`), { statusCode: 400 });
        }

        const fullProduct = await tx.product.findUnique({ where: { id: product.id } });
        let stock = fullProduct.stock;
        const price = item.priceAtAdd;

        if (item.variantId) {
          const variant = (fullProduct.variants || []).find((v) => v.id === item.variantId);
          if (!variant) throw Object.assign(new Error("Variant no longer exists"), { statusCode: 400 });
          stock = variant.stock;
        }

        if (stock < item.quantity) {
          throw Object.assign(new Error(`Insufficient stock for ${product.title}`), { statusCode: 400 });
        }

        subtotal += price * item.quantity;

        orderItemsData.push({
          productId: product.id,
          storeId: product.storeId,
          title: product.title,
          image: product.images?.[0] || "",
          variantId: item.variantId,
          price,
          quantity: item.quantity,
          itemStatus: "PENDING",
        });

        // Decrement stock
        if (item.variantId) {
          const newVariants = (fullProduct.variants || []).map((v) =>
            v.id === item.variantId ? { ...v, stock: v.stock - item.quantity } : v
          );
          await tx.product.update({
            where: { id: product.id },
            data: { variants: newVariants, salesCount: { increment: item.quantity } },
          });
        } else {
          await tx.product.update({
            where: { id: product.id },
            data: { stock: { decrement: item.quantity }, salesCount: { increment: item.quantity } },
          });
        }
      }

      // Coupon handling
      let discount = 0;
      if (cart.couponCode) {
        const coupon = await tx.coupon.findUnique({ where: { code: cart.couponCode.toUpperCase() } });
        if (coupon && coupon.isActive && coupon.expiresAt > new Date() && subtotal >= coupon.minPurchase) {
          discount = coupon.type === "PERCENTAGE" ? (subtotal * coupon.value) / 100 : coupon.value;
          if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
          await tx.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
        }
      }

      const deliveryFee = subtotal > 2000 ? 0 : 60; // simple flat-rate rule, adjust as needed
      const total = Math.max(0, subtotal - discount + deliveryFee);

      const created = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId: req.user.id,
          items: { create: orderItemsData },
          shippingAddress,
          paymentMethod,
          paymentStatus: "PENDING",
          couponCode: cart.couponCode,
          subtotal,
          discount,
          deliveryFee,
          total,
          status: "PENDING",
          timeline: [{ status: "PENDING", note: "Order placed", at: new Date().toISOString() }],
        },
        include: { items: true },
      });

      // Clear cart
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } });

      return created;
    });

    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/orders — customer's own orders
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
    res.status(200).json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/orders/:id
const getOrderById = async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({ where: { id: req.params.id }, include: { items: true } });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    const isOwner = order.userId === req.user.id;
    const isAdmin = req.user.role === "ADMIN";
    if (!isOwner && !isAdmin) {
      // sellers may view if they own an item in the order
      const store = await prisma.store.findUnique({ where: { ownerId: req.user.id } });
      const ownsItem = store && order.items.some((i) => i.storeId === store.id);
      if (!ownsItem) return res.status(403).json({ success: false, message: "Not authorized" });
    }

    res.status(200).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/orders/seller/mine — orders containing seller's products
const getSellerOrders = async (req, res, next) => {
  try {
    const store = await prisma.store.findUnique({ where: { ownerId: req.user.id } });
    if (!store) return res.status(200).json({ success: true, data: [] });

    const orders = await prisma.order.findMany({
      where: { items: { some: { storeId: store.id } } },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
    res.status(200).json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/orders/:id/status — seller/admin updates item or order status
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, itemId, note } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const order = await prisma.order.findUnique({ where: { id: req.params.id }, include: { items: true } });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    if (req.user.role === "SELLER") {
      const store = await prisma.store.findUnique({ where: { ownerId: req.user.id } });
      const ownsItem = store && order.items.some((i) => i.storeId === store.id);
      if (!ownsItem) return res.status(403).json({ success: false, message: "Not authorized" });
    }

    if (itemId) {
      const item = order.items.find((i) => i.id === itemId);
      if (!item) return res.status(404).json({ success: false, message: "Order item not found" });
      await prisma.orderItem.update({ where: { id: itemId }, data: { itemStatus: status } });
    }

    const timeline = [...(order.timeline || []), { status, note: note || "", at: new Date().toISOString() }];

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { ...(!itemId && { status }), timeline },
      include: { items: true },
    });

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/orders/:id/cancel — customer cancels own pending order
const cancelOrder = async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({ where: { id: req.params.id } });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    if (order.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }
    if (!["PENDING", "CONFIRMED"].includes(order.status)) {
      return res.status(400).json({ success: false, message: "Order can no longer be cancelled" });
    }

    const timeline = [...(order.timeline || []), { status: "CANCELLED", note: "Cancelled by customer", at: new Date().toISOString() }];

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { status: "CANCELLED", timeline },
      include: { items: true },
    });

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getSellerOrders,
  updateOrderStatus,
  cancelOrder,
};
