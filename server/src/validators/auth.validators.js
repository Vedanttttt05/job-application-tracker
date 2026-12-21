const { body } = require('express-validator');

const registerValidators = [
  body('name')
    .isString().withMessage('name must be a string')
    .trim()
    .notEmpty().withMessage('name is required')
    .isLength({ max: 100 }).withMessage('name must be at most 100 characters'),
  body('email')
    .isString().withMessage('email must be a string')
    .trim()
    .isEmail().withMessage('email must be a valid email address'),
  body('password')
    .isString().withMessage('password must be a string')
    .isLength({ min: 8, max: 72 }).withMessage('password must be 8 to 72 characters'),
];

const loginValidators = [
  body('email')
    .isString().withMessage('email must be a string')
    .trim()
    .isEmail().withMessage('email must be a valid email address'),
  body('password')
    .isString().withMessage('password must be a string')
    .notEmpty().withMessage('password is required'),
];

module.exports = { registerValidators, loginValidators };
