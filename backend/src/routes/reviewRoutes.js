const express = require("express");
const { createReview, getProductReviews, markHelpful, reportReview } = require("../controllers/reviewController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.get("/product/:productId", getProductReviews);
router.post("/", protect, createReview);
router.patch("/:id/helpful", protect, markHelpful);
router.patch("/:id/report", protect, reportReview);

module.exports = router;
