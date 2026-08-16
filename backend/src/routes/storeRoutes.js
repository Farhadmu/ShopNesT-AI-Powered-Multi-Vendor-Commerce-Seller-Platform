const express = require("express");
const {
  createStore,
  getStoreBySlug,
  getMyStore,
  updateMyStore,
  followStore,
} = require("../controllers/storeController");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();

router.post("/", protect, restrictTo("SELLER"), createStore);
router.get("/me", protect, restrictTo("SELLER"), getMyStore);
router.patch("/me", protect, restrictTo("SELLER"), updateMyStore);
router.post("/:id/follow", protect, restrictTo("CUSTOMER"), followStore);
router.get("/:slug", getStoreBySlug);

module.exports = router;
