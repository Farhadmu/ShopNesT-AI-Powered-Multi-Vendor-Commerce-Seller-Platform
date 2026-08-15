const express = require("express");
const {
  createOrder,
  getMyOrders,
  getOrderById,
  getSellerOrders,
  updateOrderStatus,
  cancelOrder,
} = require("../controllers/orderController");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();

router.use(protect);
router.post("/", createOrder);
router.get("/", getMyOrders);
router.get("/seller/mine", restrictTo("SELLER"), getSellerOrders);
router.get("/:id", getOrderById);
router.patch("/:id/status", restrictTo("SELLER", "ADMIN"), updateOrderStatus);
router.patch("/:id/cancel", cancelOrder);

module.exports = router;
