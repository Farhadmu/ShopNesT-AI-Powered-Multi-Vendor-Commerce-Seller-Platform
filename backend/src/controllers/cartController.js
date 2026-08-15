const Cart = require("../models/Cart");
const Product = require("../models/Product");

// @route GET /api/cart
const getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id }).populate({
      path: "items.product",
      select: "title images price discountPrice stock store isActive",
      populate: { path: "store", select: "name slug" },
    });

    if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });

    res.status(200).json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/cart/items
const addItem = async (req, res, next) => {
  try {
    const { productId, variantId, quantity = 1 } = req.body;
    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: "Product not available" });
    }

    let price = product.discountPrice || product.price;
    let availableStock = product.stock;

    if (variantId) {
      const variant = product.variants.id(variantId);
      if (!variant) return res.status(404).json({ success: false, message: "Variant not found" });
      price = variant.price;
      availableStock = variant.stock;
    }

    if (availableStock < quantity) {
      return res.status(400).json({ success: false, message: "Insufficient stock" });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });

    const existingItem = cart.items.find(
      (i) => String(i.product) === String(productId) && String(i.variantId || "") === String(variantId || "")
    );

    if (existingItem) {
      existingItem.quantity += Number(quantity);
    } else {
      cart.items.push({ product: productId, variantId: variantId || null, quantity, priceAtAdd: price });
    }

    await cart.save();
    res.status(200).json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/cart/items/:itemId
const updateItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ success: false, message: "Cart not found" });

    const item = cart.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });

    if (quantity <= 0) {
      item.deleteOne();
    } else {
      item.quantity = quantity;
    }

    await cart.save();
    res.status(200).json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
};

// @route DELETE /api/cart/items/:itemId
const removeItem = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ success: false, message: "Cart not found" });

    cart.items.id(req.params.itemId)?.deleteOne();
    await cart.save();

    res.status(200).json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/cart/coupon
const applyCoupon = async (req, res, next) => {
  try {
    const { code } = req.body;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ success: false, message: "Cart not found" });

    cart.couponCode = code || null;
    await cart.save();

    res.status(200).json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
};

module.exports = { getCart, addItem, updateItem, removeItem, applyCoupon };
