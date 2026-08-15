const express = require("express");
const {
  chat,
  recommend,
  generateProductContent,
  reviewSummary,
  compareProducts,
  pricingSuggestion,
  visualSearch,
} = require("../controllers/aiController");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();

router.post("/chat", protect, chat);
router.post("/recommend", recommend);
router.post("/review-summary", reviewSummary);
router.post("/compare", compareProducts);
router.post("/visual-search", visualSearch);
router.post("/product-description", protect, restrictTo("SELLER"), generateProductContent);
router.post("/pricing", protect, restrictTo("SELLER"), pricingSuggestion);

module.exports = router;
