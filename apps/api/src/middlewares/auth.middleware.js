const jwt = require('jsonwebtoken');
const { AppError } = require('../utils/errors');
const { JWT_SECRET } = require('../config/env');
const { verifiedUserwithTokenOrError } = require('../utils/verifiedWhoUserIs');

function requireAuth(req, res, next) {
  try {
    // Try to get token from cookie first (httpOnly - secure)
    let user = verifiedUserwithTokenOrError(req);
    
    req.user = {
      userId: user.userId,
      role: user.role,
      email: user.email || null
    }

    // Continue
    next();
  } catch (err) {
    // JWT errors or custom AppError → 401
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new AppError('Unauthorized', 401));
    }

    next(err);
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    // requireAuth debe haber seteado req.user
    if (!req.user) {
      return next(new AppError('Unauthorized', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Forbidden', 403));
    }

    return next();
  };
}

module.exports = { requireAuth, requireRole };

