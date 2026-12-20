const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const env = require('../config/env');

// Used when a login email is unknown, so the bcrypt compare still runs and
// response timing does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 12);

const INVALID_CREDENTIALS = 'Invalid email or password';

function signToken(user) {
  return jwt.sign({ id: user._id.toString() }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  // A duplicate email is caught by the unique index and mapped to 409 by errorHandler.
  const user = await User.create({ name, email, password });

  res.status(201).json({ user, token: signToken(user) });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    throw new AppError(401, INVALID_CREDENTIALS);
  }

  const valid = await user.comparePassword(password);
  if (!valid) {
    throw new AppError(401, INVALID_CREDENTIALS);
  }

  res.json({ user, token: signToken(user) });
});

// req.user is set by protect; passwordHash is excluded by the User schema.
const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

module.exports = { register, login, me };
