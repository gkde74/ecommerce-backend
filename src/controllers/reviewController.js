const Review = require("../models/Review");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { errorResponse } = require("../utils/helpers");

// Create review
exports.createReview = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { rating, title, comment } = req.body;

    // Validation
    if (!rating || !title || !comment) {
      return errorResponse(res, "Please provide rating, title, and comment", 400);
    }

    if (rating < 1 || rating > 5) {
      return errorResponse(res, "Rating must be between 1 and 5", 400);
    }

    // Check if product exists
    const product = await Product.findById(productId);

    if (!product) {
      return errorResponse(res, "Product not found", 404);
    }

    // Check if user already reviewed this product
    let review = await Review.findOne({
      product: productId,
      user: req.user._id,
    });

    if (review) {
      // Update existing review
      review.rating = rating;
      review.title = title;
      review.comment = comment;
      await review.save();
    } else {
      // Check if user is a verified buyer (has ordered this product)
      const order = await Order.findOne({
        user: req.user._id,
        "items.product": productId,
        orderStatus: "delivered",
      });

      review = await Review.create({
        product: productId,
        user: req.user._id,
        rating,
        title,
        comment,
        isVerifiedBuyer: !!order,
      });

      // Update product rating
      const allReviews = await Review.find({ product: productId, isApproved: true });

      const avgRating =
        allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;

      await Product.findByIdAndUpdate(productId, {
        rating: avgRating,
        numReviews: allReviews.length,
      });
    }

    await review.populate("user", "name profileImage");

    res.status(201).json({
      success: true,
      message: "Review posted successfully",
      data: review,
    });
  } catch (error) {
    next(error);
  }
};

// Get product reviews
exports.getProductReviews = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const skip = (page - 1) * limit;

    const total = await Review.countDocuments({
      product: productId,
      isApproved: true,
    });

    const reviews = await Review.find({
      product: productId,
      isApproved: true,
    })
      .populate("user", "name profileImage")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get rating distribution
    const allReviews = await Review.find({
      product: productId,
      isApproved: true,
    });

    const ratingDistribution = {
      5: allReviews.filter((r) => r.rating === 5).length,
      4: allReviews.filter((r) => r.rating === 4).length,
      3: allReviews.filter((r) => r.rating === 3).length,
      2: allReviews.filter((r) => r.rating === 2).length,
      1: allReviews.filter((r) => r.rating === 1).length,
    };

    res.status(200).json({
      success: true,
      data: {
        reviews,
        ratingDistribution,
        pagination: {
          total,
          page: parseInt(page),
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// Delete review
exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.reviewId);

    if (!review) {
      return errorResponse(res, "Review not found", 404);
    }

    // Check authorization
    if (review.user.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return errorResponse(res, "Not authorized to delete this review", 403);
    }

    await Review.findByIdAndDelete(req.params.reviewId);

    // Update product rating
    const allReviews = await Review.find({
      product: review.product,
      isApproved: true,
    });

    if (allReviews.length > 0) {
      const avgRating =
        allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;

      await Product.findByIdAndUpdate(review.product, {
        rating: avgRating,
        numReviews: allReviews.length,
      });
    } else {
      await Product.findByIdAndUpdate(review.product, {
        rating: 0,
        numReviews: 0,
      });
    }

    res.status(200).json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

// Mark review helpful (Admin only)
exports.markHelpful = async (req, res, next) => {
  try {
    const review = await Review.findByIdAndUpdate(
      req.params.reviewId,
      { $inc: { helpfulCount: 1 } },
      { new: true }
    );

    if (!review) {
      return errorResponse(res, "Review not found", 404);
    }

    res.status(200).json({
      success: true,
      message: "Review marked as helpful",
      data: review,
    });
  } catch (error) {
    next(error);
  }
};
