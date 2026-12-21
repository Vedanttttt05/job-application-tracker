// An error with an HTTP status, thrown for expected failures.
// `errors` is an optional list of { field, message } for validation failures.
class AppError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    if (errors) {
      this.errors = errors;
    }
  }
}

module.exports = AppError;
