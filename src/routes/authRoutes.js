const router = require("express").Router();
const { protect, authorize } = require("../middleware/auth");
const {
  register,
  login,
  logout,
  getCurrentUser,
  updateProfile,
} = require("../controllers/authController");

// Public routes
router.post("/register", register);
router.post("/login", login);

// Protected routes
router.get("/me", protect, getCurrentUser);
router.put("/profile", protect, updateProfile);
router.post("/logout", protect, logout);

module.exports = router;
