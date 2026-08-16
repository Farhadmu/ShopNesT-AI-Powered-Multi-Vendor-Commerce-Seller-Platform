const express = require("express");
const { getCategories, createCategory, deleteCategory } = require("../controllers/categoryController");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();

router.get("/", getCategories);
router.post("/", protect, restrictTo("ADMIN"), createCategory);
router.delete("/:id", protect, restrictTo("ADMIN"), deleteCategory);

module.exports = router;
