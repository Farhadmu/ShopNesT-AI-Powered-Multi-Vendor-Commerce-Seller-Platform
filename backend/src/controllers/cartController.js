const prisma = require("../lib/prisma");

const cartInclude = {
  items: {
    include: {
      product: {
        select: {
          id: true,
          title: true,
          images: true,
          price: true,
          discountPrice: true,
          stock: true,
          isActive: true,
          storeId: true,
          store: { select: { name: true, slug: true } },
        },
      },
    },
  },
};

const getOrCreateCart = async (userId) => {
  let cart = await prisma.cart.findUnique({ where: { userId }, include: cartInclude });
  if (!cart) {
    cart = await prisma.cart.create({ data: { userId }, include: cartInclude });
  }
  return cart;
};

// @route GET /api/cart
const getCart = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user.id);
    res.status(200).json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/cart/items
const addItem = async (req, res, next) => {
  try {
    const { productId, variantId, quantity = 1 } = req.body;
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: "Product not available" });
    }

    let price = product.discountPrice || product.price;
    let availableStock = product.stock;

    if (variantId) {
      const variant = (product.variants || []).find((v) => v.id === variantId);
      if (!variant) return res.status(404).json({ success: false, message: "Variant not found" });
      price = variant.price;
      availableStock = variant.stock;
    }

    if (availableStock < quantity) {
      return res.status(400).json({ success: false, message: "Insufficient stock" });
    }

    const cart = await getOrCreateCart(req.user.id);
    const existingItem = cart.items.find(
      (i) => i.productId === productId && (i.variantId || "") === (variantId || "")
    );

    if (existingItem) {
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: existingItem.quantity + Number(quantity) },
      });
    } else {
      await prisma.cartItem.create({
        data: { cartId: cart.id, productId, variantId: variantId || null, quantity, priceAtAdd: price },
      });
    }

    const updated = await prisma.cart.findUnique({ where: { id: cart.id }, include: cartInclude });
    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/cart/items/:itemId
const updateItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const cart = await prisma.cart.findUnique({ where: { userId: req.user.id } });
    if (!cart) return res.status(404).json({ success: false, message: "Cart not found" });

    if (quantity <= 0) {
      await prisma.cartItem.deleteMany({ where: { id: req.params.itemId, cartId: cart.id } });
    } else {
      await prisma.cartItem.updateMany({
        where: { id: req.params.itemId, cartId: cart.id },
        data: { quantity },
      });
    }

    const updated = await prisma.cart.findUnique({ where: { id: cart.id }, include: cartInclude });
    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

// @route DELETE /api/cart/items/:itemId
const removeItem = async (req, res, next) => {
  try {
    const cart = await prisma.cart.findUnique({ where: { userId: req.user.id } });
    if (!cart) return res.status(404).json({ success: false, message: "Cart not found" });

    await prisma.cartItem.deleteMany({ where: { id: req.params.itemId, cartId: cart.id } });

    const updated = await prisma.cart.findUnique({ where: { id: cart.id }, include: cartInclude });
    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/cart/coupon
const applyCoupon = async (req, res, next) => {
  try {
    const { code } = req.body;
    const cart = await prisma.cart.findUnique({ where: { userId: req.user.id } });
    if (!cart) return res.status(404).json({ success: false, message: "Cart not found" });

    const updated = await prisma.cart.update({
      where: { id: cart.id },
      data: { couponCode: code || null },
      include: cartInclude,
    });

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

module.exports = { getCart, addItem, updateItem, removeItem, applyCoupon, getOrCreateCart };
