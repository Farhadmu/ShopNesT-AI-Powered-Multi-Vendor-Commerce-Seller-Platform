const express = require("express");
const {
  getDashboardStats,
  getUsers,
  updateUserStatus,
  getSellerApplications,
  updateSellerStatus,
  getProductsForModeration,
  updateProductStatus,
  getAllOrders,
  getReportedReviews,
  moderateReview,
} = require("../controllers/adminController");
const { getAllTickets, replyToTicket } = require("../controllers/supportController");
const { getAllReturnRequests, updateReturnStatus } = require("../controllers/returnController");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();

router.use(protect, restrictTo("ADMIN"));

router.get("/dashboard", getDashboardStats);

router.get("/users", getUsers);
router.patch("/users/:id/status", updateUserStatus);

router.get("/sellers", getSellerApplications);
router.patch("/sellers/:id/status", updateSellerStatus);

router.get("/products", getProductsForModeration);
router.patch("/products/:id/status", updateProductStatus);

router.get("/orders", getAllOrders);

router.get("/reviews/reported", getReportedReviews);
router.patch("/reviews/:id/moderate", moderateReview);

router.get("/support-tickets", getAllTickets);
router.patch("/support-tickets/:id/reply", replyToTicket);

router.get("/returns", getAllReturnRequests);
router.patch("/returns/:id/status", updateReturnStatus);

module.exports = router;
