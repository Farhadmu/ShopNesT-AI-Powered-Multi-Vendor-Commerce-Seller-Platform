const Review = require("../models/Review");
const Product = require("../models/Product");
const Order = require("../models/Order");

const recalcProductRating = async (productId) => {
  const stats = await Review.aggregate([
    { $match: { product: productId, status: "VISIBLE" } },
    { $group: { _id: "$product", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  const { avg = 0, count = 0 } = stats[0] || {};
  await Product.findByIdAndUpdate(productId, { rating: avg, ratingCount: count });
};

// @route POST /api/reviews
const createReview = async (req, res, next) => {
  try {
    const { productId, rating, comment, images, orderId } = req.body;
    if (!productId || !rating) {
      return res.status(400).json({ success: false, message: "productId and rating are required" });
    }

    let verifiedPurchase = false;
    if (orderId) {
      const order = await Order.findOne({
        _id: orderId,
        user: req.user._id,
        "items.product": productId,
        status: "DELIVERED",
      });
      verifiedPurchase = !!order;
    }

    const review = await Review.create({
      product: productId,
      user: req.user._id,
      order: orderId || null,
      rating,
      comment,
      images,
      verifiedPurchase,
    });

    await recalcProductRating(productId);

    res.status(201).json({ success: true, data: review });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/reviews/product/:productId
const getProductReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ product: req.params.productId, status: "VISIBLE" })
      .populate("user", "name photo")
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/reviews/:id/helpful
const markHelpful = async (req, res, next) => {
  try {
    const review = await Review.findByIdAndUpdate(req.params.id, { $inc: { helpfulCount: 1 } }, { new: true });
    res.status(200).json({ success: true, data: review });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/reviews/:id/report
const reportReview = async (req, res, next) => {
  try {
    const review = await Review.findByIdAndUpdate(req.params.id, { reported: true }, { new: true });
    res.status(200).json({ success: true, data: review });
  } catch (err) {
    next(err);
  }
};

module.exports = { createReview, getProductReviews, markHelpful, reportReview };
