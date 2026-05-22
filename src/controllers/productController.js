
const Product = require("../models/Product");
const Category = require("../models/Category");
const Files = require("../models/File");
const Review = require("../models/Review");
const {
  generatePagination,
  buildFilterQuery,
  buildSortQuery,
  successResponse,
  errorResponse,
} = require("../utils/helpers");

// Get all products with filtering and pagination
exports.getAllProducts = async (req, res, next) => {
  try {
    const { page, limit, search, category, minPrice, maxPrice, rating, sort } = req.query;

    const { skip, limit: pageLimit } = generatePagination(page, limit);

    // Build filter
    const filter = buildFilterQuery(req.query, ["name", "description"]);

    // Build sort
    const sortBy = buildSortQuery(sort);

    // Get total count for pagination
    const total = await Product.countDocuments(filter);

    // Fetch products
    const products = await Product.find(filter)
      .populate("category", "name slug")
      .populate("seller", "name email")
      .populate("images", "url publicId")
      .populate("thumbnail", "url publicId")
      .sort(sortBy)
      .skip(skip)
      .limit(pageLimit)
      .lean();

    res.status(200).json({
      success: true,
      data: {
        products,
        pagination: {
          total,
          page: parseInt(page) || 1,
          pages: Math.ceil(total / pageLimit),
          limit: pageLimit,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get single product
exports.getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate("category", "name slug")
      .populate("seller", "name email phone")
      .populate("images", "url publicId")
      .populate("thumbnail", "url publicId")
      .populate({
        path: "reviews",
        model: "Review",
        select: "rating title comment user createdAt",
        populate: {
          path: "user",
          select: "name profileImage",
        },
      });

    if (!product) {
      return errorResponse(res, "Product not found", 404);
    }

    // Increment views
    product.views += 1;
    await product.save();

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// Get products by category
exports.getProductsByCategory = async (req, res, next) => {
  try {
    const { categorySlug } = req.params;
    const { page, limit, sort } = req.query;

    const { skip, limit: pageLimit } = generatePagination(page, limit);

    // Find category
    const category = await Category.findOne({ slug: categorySlug });

    if (!category) {
      return errorResponse(res, "Category not found", 404);
    }

    const sortBy = buildSortQuery(sort);

    const filter = {
      category: category._id,
      isActive: true,
    };

    const total = await Product.countDocuments(filter);

    const products = await Product.find(filter)
      .populate("images", "url publicId")
      .populate("thumbnail", "url publicId")
      .sort(sortBy)
      .skip(skip)
      .limit(pageLimit)
      .lean();

    res.status(200).json({
      success: true,
      data: {
        category,
        products,
        pagination: {
          total,
          page: parseInt(page) || 1,
          pages: Math.ceil(total / pageLimit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// Create product (Admin/Seller only)
exports.createProduct = async (req, res, next) => {
  try {
    const { name, description, price, category, stock, sku, specifications } = req.body;

    if (!name || !description || !price || !category || stock === undefined) {
      return errorResponse(res, "Please provide all required fields", 400);
    }

    const { images, thumbnail } = req.body;

    const product = await Product.create({
      name,
      description,
      price,
      category,
      stock,
      sku,
      specifications,
      images,
      thumbnail,
      seller: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// Update product (Admin/Seller only)
exports.updateProduct = async (req, res, next) => {
  try {
    let product = await Product.findById(req.params.id);

    if (!product) {
      return errorResponse(res, "Product not found", 404);
    }

    // Check authorization
    if (product.seller.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return errorResponse(res, "Not authorized to update this product", 403);
    }

    product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
      .populate("images", "url publicId")
      .populate("thumbnail", "url publicId");

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// Delete product (Admin/Seller only)
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return errorResponse(res, "Product not found", 404);
    }

    // Check authorization
    if (product.seller.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return errorResponse(res, "Not authorized to delete this product", 403);
    }

    await Product.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

// Get featured products
exports.getFeaturedProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ isFeatured: true, isActive: true })
      .populate("category", "name slug")
      .populate("images", "url publicId")
      .populate("thumbnail", "url publicId")
      .limit(10)
      .lean();

    res.status(200).json({
      success: true,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};
