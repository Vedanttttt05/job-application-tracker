// Wraps an async route handler so a rejected promise is passed to next(),
// which sends it to the centralized errorHandler.
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
