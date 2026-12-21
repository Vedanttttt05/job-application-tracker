const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const env = require('../config/env');

// Reads "Authorization: Bearer <token>", verifies it, loads the user into req.user.
// Invalid or expired tokens throw a JsonWebTokenError / TokenExpiredError, which
// errorHandler maps to 401.
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'Authentication required');
  }

  const payload = jwt.verify(token, env.jwtSecret);

  const user = await User.findById(payload.id);
  if (!user) {
    throw new AppError(401, 'Authentication required');
  }

  req.user = user;
  next();
});

module.exports = protect;
