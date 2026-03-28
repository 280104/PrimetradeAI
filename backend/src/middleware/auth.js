const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendError } = require('../utils/apiResponse');
const logger = require('../utils/logger');

/**
 * Protect routes - verifies JWT token
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Get token from header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return sendError(res, { message: 'Access denied. No token provided.', statusCode: 401 });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Check if user still exists
    const user = await User.findById(decoded.id).select('+passwordChangedAt');
    if (!user) {
      return sendError(res, { message: 'The user belonging to this token no longer exists.', statusCode: 401 });
    }

    // Check if user account is active
    if (!user.isActive) {
      return sendError(res, { message: 'Your account has been deactivated. Contact support.', statusCode: 401 });
    }

    // Check if user changed password after token was issued
    if (user.changedPasswordAfter(decoded.iat)) {
      return sendError(res, { message: 'Password recently changed. Please log in again.', statusCode: 401 });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return sendError(res, { message: 'Invalid token. Please log in again.', statusCode: 401 });
    }
    if (error.name === 'TokenExpiredError') {
      return sendError(res, { message: 'Token expired. Please log in again.', statusCode: 401 });
    }
    logger.error(`Auth middleware error: ${error.message}`);
    return sendError(res, { message: 'Authentication failed.', statusCode: 500 });
  }
};

/**
 * Restrict to specific roles
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return sendError(res, {
        message: `Access denied. Role '${req.user.role}' is not authorized to perform this action.`,
        statusCode: 403,
      });
    }
    next();
  };
};

/**
 * Optional auth - attaches user if token present but doesn't block
 */
const optionalAuth = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id);
    }
    next();
  } catch {
    next(); // Silently skip invalid tokens
  }
};

module.exports = { protect, restrictTo, optionalAuth };
