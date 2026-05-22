const router = require("express").Router();
const { protect, authorize } = require("../middleware/auth");
const {
  createReview,
  getProductReviews,
  deleteReview,
  markHelpful,
} = require("../controllers/reviewController");

// Public route
router.get("/product/:productId", getProductReviews);

// Protected routes
router.post("/product/:productId", protect, createReview);
router.delete("/:reviewId", protect, deleteReview);

// Admin routes
router.put("/:reviewId/helpful", protect, authorize("admin"), markHelpful);

module.exports = router;
