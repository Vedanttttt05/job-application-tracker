const AppError = require('../utils/AppError');
const env = require('../config/env');

// Converts any error into an AppError-like shape: { statusCode, message, errors? }.
function normalize(err) {
  if (err instanceof AppError) {
    return { statusCode: err.statusCode, message: err.message, errors: err.errors };
  }

  // Mongoose schema validation (e.g. required field missing)
  if (err.name === 'ValidationError' && err.errors) {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return { statusCode: 400, message: 'Validation failed', errors };
  }

  // Malformed ObjectId in a URL parameter
  if (err.name === 'CastError') {
    return { statusCode: 404, message: 'Resource not found' };
  }

  // Duplicate key (unique index), e.g. email already registered
  if (err.code === 11000) {
    const field = err.keyValue ? Object.keys(err.keyValue)[0] : undefined;
    if (field === 'email') {
      return { statusCode: 409, message: 'Email is already registered' };
    }
    return { statusCode: 409, message: 'Duplicate value' };
  }

  // Bad or expired JWT
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return { statusCode: 401, message: 'Invalid or expired token' };
  }

  // Malformed JSON in the request body
  if (err.type === 'entity.parse.failed') {
    return { statusCode: 400, message: 'Malformed JSON in request body' };
  }

  return { statusCode: 500, message: 'Internal server error' };
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const { statusCode, message, errors } = normalize(err);

  if (statusCode >= 500) {
    console.error(err);
  }

  // In development, show the real message for unexpected errors; never send stack traces.
  const safeMessage =
    statusCode === 500 && env.nodeEnv !== 'production' ? err.message || message : message;

  const body = { message: safeMessage };
  if (errors) {
    body.errors = errors;
  }

  res.status(statusCode).json(body);
}

module.exports = errorHandler;
