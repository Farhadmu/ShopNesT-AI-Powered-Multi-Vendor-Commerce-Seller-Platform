const express = require("express");
const {
  getProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  getMyProducts,
} = require("../controllers/productController");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();

router.get("/", getProducts);
router.get("/seller/mine", protect, restrictTo("SELLER"), getMyProducts);
router.get("/:slug", getProductBySlug);
router.post("/", protect, restrictTo("SELLER"), createProduct);
router.patch("/:id", protect, restrictTo("SELLER"), updateProduct);
router.delete("/:id", protect, restrictTo("SELLER"), deleteProduct);

module.exports = router;
