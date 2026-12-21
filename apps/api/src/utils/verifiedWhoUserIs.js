const jwt = require('jsonwebtoken');
const { AppError } = require('./errors');
const { JWT_SECRET } = require('../config/env');

module.exports = { verifiedUserwithTokenOrError };

function verifiedUserwithTokenOrError(req) {
  let token = req.cookies?.accessToken;

  if (!token) {
    const authHeader = req.headers.authorization;
    if (authHeader) {
      const [scheme, headerToken] = authHeader.split(' ');
      if (scheme === 'Bearer' && headerToken) {
        token = headerToken;
      }
    }
  }
  if(!token) {
    throw new AppError('Unauthorized', 401);
  }
  const decoded = jwt.verify(token, JWT_SECRET);

  if (!decoded.role) {
    throw new AppError('Unauthorized', 401);
  }

  return {
    userId: decoded.sub,
    role: decoded.role,
    email: decoded.email || null
  }
}