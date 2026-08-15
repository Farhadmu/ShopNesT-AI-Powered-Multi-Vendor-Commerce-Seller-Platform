const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Coupon = require("../models/Coupon");
const Store = require("../models/Store");

const generateOrderNumber = () => {
  return `SN-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`;
};

// @route POST /api/orders — checkout
const createOrder = async (req, res, next) => {
  try {
    const { shippingAddress, paymentMethod = "COD" } = req.body;

    if (!shippingAddress?.addressLine || !shippingAddress?.city || !shippingAddress?.phone) {
      return res.status(400).json({ success: false, message: "Complete shipping address is required" });
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: "Cart is empty" });
    }

    let subtotal = 0;
    const orderItems = [];

    for (const item of cart.items) {
      const product = item.product;
      if (!product || !product.isActive) {
        return res.status(400).json({ success: false, message: `Product unavailable: ${item.product?.title || item.product}` });
      }

      let stock = product.stock;
      let price = item.priceAtAdd;

      if (item.variantId) {
        const variant = product.variants.id(item.variantId);
        if (!variant) return res.status(400).json({ success: false, message: "Variant no longer exists" });
        stock = variant.stock;
      }

      if (stock < item.quantity) {
        return res.status(400).json({ success: false, message: `Insufficient stock for ${product.title}` });
      }

      subtotal += price * item.quantity;

      orderItems.push({
        product: product._id,
        store: product.store,
        title: product.title,
        image: product.images?.[0] || "",
        variantId: item.variantId,
        price,
        quantity: item.quantity,
        itemStatus: "PENDING",
      });

      // Decrement stock
      if (item.variantId) {
        product.variants.id(item.variantId).stock -= item.quantity;
      } else {
        product.stock -= item.quantity;
      }
      product.salesCount += item.quantity;
      await product.save();
    }

    // Coupon handling
    let discount = 0;
    if (cart.couponCode) {
      const coupon = await Coupon.findOne({ code: cart.couponCode.toUpperCase(), isActive: true });
      if (coupon && coupon.expiresAt > new Date() && subtotal >= coupon.minPurchase) {
        discount = coupon.type === "PERCENTAGE" ? (subtotal * coupon.value) / 100 : coupon.value;
        if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
        coupon.usedCount += 1;
        await coupon.save();
      }
    }

    const deliveryFee = subtotal > 2000 ? 0 : 60; // simple flat-rate rule, adjust as needed
    const total = Math.max(0, subtotal - discount + deliveryFee);

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      paymentMethod,
      paymentStatus: paymentMethod === "COD" ? "PENDING" : "PENDING",
      couponCode: cart.couponCode,
      subtotal,
      discount,
      deliveryFee,
      total,
      status: "PENDING",
      timeline: [{ status: "PENDING", note: "Order placed" }],
    });

    // Clear cart
    cart.items = [];
    cart.couponCode = null;
    await cart.save();

    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/orders — customer's own orders
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/orders/:id
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    const isOwner = String(order.user) === String(req.user._id);
    const isAdmin = req.user.role === "ADMIN";
    if (!isOwner && !isAdmin) {
      // sellers may view if they own an item in the order
      const store = await Store.findOne({ owner: req.user._id });
      const ownsItem = store && order.items.some((i) => String(i.store) === String(store._id));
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
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) return res.status(200).json({ success: true, data: [] });

    const orders = await Order.find({ "items.store": store._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/orders/:id/status — seller/admin updates item or order status
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, itemId, note } = req.body;
    const validStatuses = [
      "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED",
      "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "RETURNED", "REFUNDED",
    ];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    if (req.user.role === "SELLER") {
      const store = await Store.findOne({ owner: req.user._id });
      const ownsItem = store && order.items.some((i) => String(i.store) === String(store._id));
      if (!ownsItem) return res.status(403).json({ success: false, message: "Not authorized" });
    }

    if (itemId) {
      const item = order.items.id(itemId);
      if (!item) return res.status(404).json({ success: false, message: "Order item not found" });
      item.itemStatus = status;
    } else {
      order.status = status;
    }

    order.timeline.push({ status, note: note || "" });
    await order.save();

    res.status(200).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/orders/:id/cancel — customer cancels own pending order
const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    if (String(order.user) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }
    if (!["PENDING", "CONFIRMED"].includes(order.status)) {
      return res.status(400).json({ success: false, message: "Order can no longer be cancelled" });
    }

    order.status = "CANCELLED";
    order.timeline.push({ status: "CANCELLED", note: "Cancelled by customer" });
    await order.save();

    res.status(200).json({ success: true, data: order });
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
