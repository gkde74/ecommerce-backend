const router = require("express").Router();
const { protect, authorize } = require("../middleware/auth");
const Category = require("../models/Category");
const { errorResponse } = require("../utils/helpers");

// Get all categories
router.get("/", async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true })
      .populate("parent", "name slug")
      .lean();

    res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
});

// Get category by slug
router.get("/:slug", async (req, res, next) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug }).populate(
      "parent",
      "name slug"
    );

    if (!category) {
      return errorResponse(res, "Category not found", 404);
    }

    res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    next(error);
  }
});

// Create category (Admin only)
router.post("/", protect, authorize("admin"), async (req, res, next) => {
  try {
    const { name, description, parent } = req.body;

    if (!name) {
      return errorResponse(res, "Category name is required", 400);
    }

    const category = await Category.create({
      name,
      description,
      parent,
    });

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
});

// Update category (Admin only)
router.put("/:id", protect, authorize("admin"), async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!category) {
      return errorResponse(res, "Category not found", 404);
    }

    res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
});

// Delete category (Admin only)
router.delete("/:id", protect, authorize("admin"), async (req, res, next) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);

    if (!category) {
      return errorResponse(res, "Category not found", 404);
    }

    res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
