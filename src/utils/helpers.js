exports.validateEmail = (email) => {
  const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
  return emailRegex.test(email);
};

exports.validatePhone = (phone) => {
  const phoneRegex = /^\d{10}$/;
  return phoneRegex.test(phone);
};

exports.generatePagination = (page = 1, limit = 10) => {
  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  return {
    skip,
    limit: limitNum,
    page: pageNum,
  };
};

exports.buildFilterQuery = (query, searchFields = []) => {
  const filter = {};

  // Search in multiple fields
  if (query.search && searchFields.length > 0) {
    filter.$text = { $search: query.search };
  }

  // Category filter
  if (query.category) {
    filter.category = query.category;
  }

  // Price range filter
  if (query.minPrice || query.maxPrice) {
    filter.price = {};
    if (query.minPrice) filter.price.$gte = parseFloat(query.minPrice);
    if (query.maxPrice) filter.price.$lte = parseFloat(query.maxPrice);
  }

  // Rating filter
  if (query.rating) {
    filter.rating = { $gte: parseFloat(query.rating) };
  }

  // Active status
  filter.isActive = true;

  return filter;
};

exports.buildSortQuery = (sortBy = "-createdAt") => {
  const sortMap = {
    newest: "-createdAt",
    oldest: "createdAt",
    "price-low": "price",
    "price-high": "-price",
    "rating-high": "-rating",
    "rating-low": "rating",
    popular: "-views",
  };

  return sortMap[sortBy] || sortMap["newest"];
};

exports.successResponse = (res, data, message = "Success", statusCode = 200) => {
  res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

exports.errorResponse = (res, message = "Error", statusCode = 400, errors = null) => {
  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
  });
};
