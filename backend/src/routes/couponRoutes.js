const express = require("express");
const { createCoupon, validateCoupon, getMyCoupons, deleteCoupon } = require("../controllers/couponController");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();

router.get("/validate/:code", validateCoupon);
router.post("/", protect, restrictTo("SELLER", "ADMIN"), createCoupon);
router.get("/mine", protect, restrictTo("SELLER"), getMyCoupons);
router.delete("/:id", protect, restrictTo("SELLER", "ADMIN"), deleteCoupon);

module.exports = router;
