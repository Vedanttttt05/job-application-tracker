const AppError = require('../utils/AppError');

// Runs when no route matched; forwards a 404 to errorHandler.
function notFound(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

module.exports = notFound;
