const express = require("express");
const { getAnalytics } = require("../controllers/sellerController");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();

router.get("/analytics", protect, restrictTo("SELLER"), getAnalytics);

module.exports = router;
