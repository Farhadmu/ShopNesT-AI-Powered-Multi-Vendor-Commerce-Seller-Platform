const express = require("express");
const { getCart, addItem, updateItem, removeItem, applyCoupon } = require("../controllers/cartController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect);
router.get("/", getCart);
router.post("/items", addItem);
router.patch("/items/:itemId", updateItem);
router.delete("/items/:itemId", removeItem);
router.post("/coupon", applyCoupon);

module.exports = router;
