const router = require("express").Router();
const { protect, authorize } = require("../middleware/auth");
const {
  getAllProducts,
  getProduct,
  getProductsByCategory,
  createProduct,
  updateProduct,
  deleteProduct,
  getFeaturedProducts,
} = require("../controllers/productController");

// Public routes
router.get("/", getAllProducts);
router.get("/featured", getFeaturedProducts);
router.get("/category/:categorySlug", getProductsByCategory);
router.get("/:id", getProduct);

// Protected routes (Admin/Seller)
router.post("/", protect, authorize("admin", "seller"), createProduct);
router.put("/:id", protect, authorize("admin", "seller"), updateProduct);
router.delete("/:id", protect, authorize("admin", "seller"), deleteProduct);

module.exports = router;
