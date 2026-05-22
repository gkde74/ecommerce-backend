const Cart = require("../models/Cart");
const Product = require("../models/Product");
const { successResponse, errorResponse } = require("../utils/helpers");

// Get cart
exports.getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id }).populate({
      path: "items.product",
      populate: [
        { path: "images", select: "url publicId" },
        { path: "thumbnail", select: "url publicId" },
      ],
    });

    if (!cart) {
      cart = await Cart.create({ user: req.user._id });
    }

    res.status(200).json({
      success: true,
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

// Add item to cart
exports.addToCart = async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;

    if (!productId || !quantity || quantity < 1) {
      return errorResponse(res, "Invalid product or quantity", 400);
    }

    // Get product
    const product = await Product.findById(productId);

    if (!product) {
      return errorResponse(res, "Product not found", 404);
    }

    if (product.stock < quantity) {
      return errorResponse(res, "Insufficient stock", 400);
    }

    // Find or create cart
    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      cart = await Cart.create({ user: req.user._id });
    }

    // Check if item already in cart
    const existingItem = cart.items.find(
      (item) => item.product.toString() === productId
    );

    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      cart.items.push({
        product: productId,
        quantity,
        price: product.discountPrice || product.price,
      });
    }

    await cart.save();

    // Populate product details before sending response
    await cart.populate({
      path: "items.product",
      populate: [
        { path: "images", select: "url publicId" },
        { path: "thumbnail", select: "url publicId" },
      ],
    });

    res.status(200).json({
      success: true,
      message: "Item added to cart",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

// Update cart item
exports.updateCartItem = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const { quantity } = req.body;

    if (quantity < 1) {
      return errorResponse(res, "Quantity must be at least 1", 400);
    }

    const cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      return errorResponse(res, "Cart not found", 404);
    }

    const item = cart.items.find((item) => item._id.toString() === itemId);

    if (!item) {
      return errorResponse(res, "Item not found in cart", 404);
    }

    // Check stock
    const product = await Product.findById(item.product);

    if (product.stock < quantity) {
      return errorResponse(res, "Insufficient stock", 400);
    }

    item.quantity = quantity;
    await cart.save();

    await cart.populate({
      path: "items.product",
      populate: [
        { path: "images", select: "url publicId" },
        { path: "thumbnail", select: "url publicId" },
      ],
    });

    res.status(200).json({
      success: true,
      message: "Cart updated",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

// Remove from cart
exports.removeFromCart = async (req, res, next) => {
  try {
    const { itemId } = req.params;

    const cart = await Cart.findOneAndUpdate(
      { user: req.user._id },
      { $pull: { items: { _id: itemId } } },
      { new: true }
    ).populate({
      path: "items.product",
      populate: [
        { path: "images", select: "url publicId" },
        { path: "thumbnail", select: "url publicId" },
      ],
    });

    if (!cart) {
      return errorResponse(res, "Cart not found", 404);
    }

    res.status(200).json({
      success: true,
      message: "Item removed from cart",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

// Clear cart
exports.clearCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOneAndUpdate(
      { user: req.user._id },
      { items: [] },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: "Cart cleared",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};
