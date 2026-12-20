const { body, query } = require('express-validator');
const { STATUSES } = require('../models/Application');

const statusMessage = `status must be one of: ${STATUSES.join(', ')}`;

const createValidators = [
  body('company')
    .isString().withMessage('company must be a string')
    .trim()
    .notEmpty().withMessage('company is required')
    .isLength({ max: 100 }).withMessage('company must be at most 100 characters'),
  body('role')
    .isString().withMessage('role must be a string')
    .trim()
    .notEmpty().withMessage('role is required')
    .isLength({ max: 100 }).withMessage('role must be at most 100 characters'),
  body('status')
    .optional()
    .isIn(STATUSES).withMessage(statusMessage),
  body('appliedDate')
    .optional()
    .isISO8601().withMessage('appliedDate must be an ISO 8601 date')
    .toDate(),
  body('notes')
    .optional()
    .isString().withMessage('notes must be a string')
    .isLength({ max: 5000 }).withMessage('notes must be at most 5000 characters'),
];

// Same rules as create, but every field is optional.
const updateValidators = [
  body('company')
    .optional()
    .isString().withMessage('company must be a string')
    .trim()
    .notEmpty().withMessage('company cannot be empty')
    .isLength({ max: 100 }).withMessage('company must be at most 100 characters'),
  body('role')
    .optional()
    .isString().withMessage('role must be a string')
    .trim()
    .notEmpty().withMessage('role cannot be empty')
    .isLength({ max: 100 }).withMessage('role must be at most 100 characters'),
  body('status')
    .optional()
    .isIn(STATUSES).withMessage(statusMessage),
  body('appliedDate')
    .optional()
    .isISO8601().withMessage('appliedDate must be an ISO 8601 date')
    .toDate(),
  body('notes')
    .optional()
    .isString().withMessage('notes must be a string')
    .isLength({ max: 5000 }).withMessage('notes must be at most 5000 characters'),
];

const listValidators = [
  query('status')
    .optional()
    .isIn(STATUSES).withMessage(statusMessage),
];

module.exports = { createValidators, updateValidators, listValidators };
