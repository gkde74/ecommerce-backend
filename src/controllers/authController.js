const User = require("../models/User");
const jwt = require("jsonwebtoken");

const {
  validateEmail,
  successResponse,
  errorResponse,
} = require("../utils/helpers");

// Generate Refresh Token
const generateRefreshToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRE,
  });
};

// =====================
// REGISTER
// =====================
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    console.log("req.body:", req.body);
    // Validation
    if (!name || !email || !password) {
      return errorResponse(res, "All fields required", 400);
    }

    if (!validateEmail(email)) {
      return errorResponse(res, "Invalid email", 400);
    }

    if (password.length < 6) {
      return errorResponse(res, "Password min 6 chars", 400);
    }

    // Exists
    const existing = await User.findOne({
      email,
    });

    if (existing) {
      return errorResponse(res, "User already exists", 409);
    }

    // Create
    const user = await User.create({
      name,
      email,
      password,
      phone,
    });

    // Tokens
    const accessToken = user.getJWT();

    const refreshToken = generateRefreshToken(user._id);

    // Save token
    user.refreshTokens = [
      {
        token: refreshToken,
      },
    ];

    await user.save({
      validateBeforeSave: false,
    });

    return successResponse(
      res,
      {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        accessToken,
        refreshToken,
      },

      "Registration successful",

      201,
    );
  } catch (err) {
    next(err);
  }
};

// =====================
// LOGIN
// =====================
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return errorResponse(res, "Email and password required", 400);
    }

    const user = await User.findOne({
      email,
    }).select("+password");

    if (!user) {
      return errorResponse(res, "Invalid credentials", 401);
    }

    const match = await user.matchPassword(password);

    if (!match) {
      return errorResponse(res, "Invalid credentials", 401);
    }

    const accessToken = user.getJWT();

    const refreshToken = generateRefreshToken(user._id);

    // Keep latest 5
    user.refreshTokens.push({
      token: refreshToken,
    });

    user.refreshTokens = user.refreshTokens.slice(-5);

    await user.save({
      validateBeforeSave: false,
    });

    return successResponse(
      res,
      {
        user: {
          id: user._id,

          name: user.name,

          email: user.email,

          role: user.role,
        },

        accessToken,

        refreshToken,
      },

      "Login successful",
    );
  } catch (err) {
    next(err);
  }
};

// =====================
// LOGOUT
// =====================
exports.logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    await User.updateOne(
      {
        _id: req.user._id,
      },

      {
        $pull: {
          refreshTokens: {
            token: refreshToken,
          },
        },
      },
    );

    return successResponse(
      res,

      null,

      "Logout successful",
    );
  } catch (err) {
    next(err);
  }
};

// =====================
// REFRESH TOKEN
// =====================
exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return errorResponse(res, "Refresh token required", 401);
    }

    const decoded = jwt.verify(
      refreshToken,

      process.env.REFRESH_TOKEN_SECRET,
    );

    const user = await User.findById(decoded.id);

    if (!user) {
      return errorResponse(res, "User not found", 404);
    }

    const exists = user.refreshTokens.some((r) => r.token === refreshToken);

    if (!exists) {
      return errorResponse(res, "Invalid refresh token", 401);
    }

    const accessToken = user.getJWT();

    return successResponse(
      res,

      {
        accessToken,
      },

      "Token refreshed",
    );
  } catch (err) {
    next(err);
  }
};

// =====================
// CURRENT USER
// =====================
exports.getCurrentUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select(
      "-password -refreshTokens",
    );

    return successResponse(
      res,

      user,
    );
  } catch (err) {
    next(err);
  }
};

// =====================
// UPDATE PROFILE
// =====================
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone, address } = req.body;

    const user = await User.findById(req.user._id);

    if (!user) {
      return errorResponse(res, "User not found", 404);
    }

    user.name = name ?? user.name;

    user.phone = phone ?? user.phone;

    user.address = address ?? user.address;

    await user.save();

    return successResponse(
      res,

      user,

      "Profile updated",
    );
  } catch (err) {
    next(err);
  }
};




