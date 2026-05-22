const router = require("express").Router();
const { protect, authorize } = require("../middleware/auth");
const {
  createOrder,
  getMyOrders,
  getOrder,
  updateOrderStatus,
  cancelOrder,
  getAllOrders,
} = require("../controllers/orderController");

// User routes
router.post("/", protect, createOrder);
router.get("/my-orders", protect, getMyOrders);
router.get("/:id", protect, getOrder);
router.post("/:id/cancel", protect, cancelOrder);

// Admin routes
router.get("/", protect, authorize("admin"), getAllOrders);
router.put("/:id", protect, authorize("admin"), updateOrderStatus);

module.exports = router;
