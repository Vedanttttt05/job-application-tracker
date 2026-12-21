const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Takes an array of express-validator chains and returns middleware that runs
// them. If any check fails, throws a 400 AppError listing each field and message.
function validate(chains) {
  return asyncHandler(async (req, res, next) => {
    for (const chain of chains) {
      await chain.run(req);
    }

    const result = validationResult(req);
    if (result.isEmpty()) {
      return next();
    }

    const errors = result.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    throw new AppError(400, 'Validation failed', errors);
  });
}

module.exports = validate;
