const prisma = require("../lib/prisma");

const recalcProductRating = async (productId) => {
  const agg = await prisma.review.aggregate({
    where: { productId, status: "VISIBLE" },
    _avg: { rating: true },
    _count: { rating: true },
  });
  await prisma.product.update({
    where: { id: productId },
    data: { rating: agg._avg.rating || 0, ratingCount: agg._count.rating || 0 },
  });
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
      const order = await prisma.order.findFirst({
        where: { id: orderId, userId: req.user.id, status: "DELIVERED", items: { some: { productId } } },
      });
      verifiedPurchase = !!order;
    }

    const review = await prisma.review.create({
      data: {
        productId,
        userId: req.user.id,
        orderId: orderId || null,
        rating,
        comment: comment || "",
        images: images || [],
        verifiedPurchase,
      },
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
    const reviews = await prisma.review.findMany({
      where: { productId: req.params.productId, status: "VISIBLE" },
      include: { user: { select: { name: true, image: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.status(200).json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/reviews/:id/helpful
const markHelpful = async (req, res, next) => {
  try {
    const review = await prisma.review.update({
      where: { id: req.params.id },
      data: { helpfulCount: { increment: 1 } },
    });
    res.status(200).json({ success: true, data: review });
  } catch (err) {
    next(err);
  }
};

// @route PATCH /api/reviews/:id/report
const reportReview = async (req, res, next) => {
  try {
    const review = await prisma.review.update({ where: { id: req.params.id }, data: { reported: true } });
    res.status(200).json({ success: true, data: review });
  } catch (err) {
    next(err);
  }
};

module.exports = { createReview, getProductReviews, markHelpful, reportReview };
