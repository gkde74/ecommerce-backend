const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const { errorResponse } = require("../utils/helpers");

// Create order
exports.createOrder = async (req, res, next) => {
  try {
    const { shippingAddress, paymentMethod, notes } = req.body;

    // Validation
    if (!shippingAddress || !paymentMethod) {
      return errorResponse(res, "Please provide shipping address and payment method", 400);
    }

    // Get user's cart
    const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");

    if (!cart || cart.items.length === 0) {
      return errorResponse(res, "Cart is empty", 400);
    }

    // Check stock and prepare order items
    const orderItems = [];

    for (const item of cart.items) {
      const product = item.product;

      if (product.stock < item.quantity) {
        return errorResponse(
          res,
          `Insufficient stock for ${product.name}`,
          400
        );
      }

      orderItems.push({
        product: product._id,
        quantity: item.quantity,
        price: item.price,
        total: item.price * item.quantity,
      });

      // Reduce product stock
      product.stock -= item.quantity;
      await product.save();
    }

    // Calculate totals
    const subtotal = orderItems.reduce((sum, item) => sum + item.total, 0);
    const taxAmount = subtotal * 0.18; // 18% tax
    const shippingCost = subtotal > 500 ? 0 : 100; // Free shipping above 500
    const totalAmount = subtotal + taxAmount + shippingCost;

    // Create order
    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      billingAddress: shippingAddress, // Default billing same as shipping
      subtotal,
      taxAmount,
      shippingCost,
      totalAmount,
      paymentMethod,
      notes,
      paymentStatus: paymentMethod === "cod" ? "pending" : "pending",
    });

    // Clear cart
    await Cart.updateOne({ user: req.user._id }, { items: [] });

    // Populate user details
    await order.populate("user", "name email phone");
    await order.populate({
      path: "items.product",
      select: "name price images thumbnail",
      populate: [
        { path: "images", select: "url publicId" },
        { path: "thumbnail", select: "url publicId" },
      ],
    });

    res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// Get user's orders
exports.getMyOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const skip = (page - 1) * limit;

    const total = await Order.countDocuments({ user: req.user._id });

    const orders = await Order.find({ user: req.user._id })
      .populate({
        path: "items.product",
        select: "name price images thumbnail",
        populate: [
          { path: "images", select: "url publicId" },
          { path: "thumbnail", select: "url publicId" },
        ],
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      data: {
        orders,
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

// Get single order
exports.getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate({
        path: "items.product",
        populate: [
          { path: "images", select: "url publicId" },
          { path: "thumbnail", select: "url publicId" },
        ],
      })
      .populate("user", "name email phone address");

    if (!order) {
      return errorResponse(res, "Order not found", 404);
    }

    // Check authorization
    if (order.user._id.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return errorResponse(res, "Not authorized to view this order", 403);
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// Update order status (Admin only)
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { orderStatus, paymentStatus, trackingNumber } = req.body;

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      {
        orderStatus: orderStatus || undefined,
        paymentStatus: paymentStatus || undefined,
        trackingNumber: trackingNumber || undefined,
      },
      { new: true, runValidators: true }
    );

    if (!order) {
      return errorResponse(res, "Order not found", 404);
    }

    res.status(200).json({
      success: true,
      message: "Order updated successfully",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// Cancel order
exports.cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return errorResponse(res, "Order not found", 404);
    }

    // Check authorization
    if (order.user.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return errorResponse(res, "Not authorized to cancel this order", 403);
    }

    // Can only cancel pending or confirmed orders
    if (!["pending", "confirmed"].includes(order.orderStatus)) {
      return errorResponse(
        res,
        `Cannot cancel order with status ${order.orderStatus}`,
        400
      );
    }

    // Restore product stock
    for (const item of order.items) {
      const product = await Product.findById(item.product);
      product.stock += item.quantity;
      await product.save();
    }

    order.orderStatus = "cancelled";
    await order.save();

    res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// Get all orders (Admin only)
exports.getAllOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, orderStatus, paymentStatus } = req.query;

    const filter = {};

    if (orderStatus) filter.orderStatus = orderStatus;
    if (paymentStatus) filter.paymentStatus = paymentStatus;

    const skip = (page - 1) * limit;
    const total = await Order.countDocuments(filter);

    const orders = await Order.find(filter)
      .populate("user", "name email")
      .populate({
        path: "items.product",
        select: "name price images thumbnail",
        populate: [
          { path: "images", select: "url publicId" },
          { path: "thumbnail", select: "url publicId" },
        ],
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      data: {
        orders,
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
