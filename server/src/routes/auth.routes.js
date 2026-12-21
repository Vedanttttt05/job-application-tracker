const express = require('express');
const { register, login, me } = require('../controllers/auth.controller');
const { registerValidators, loginValidators } = require('../validators/auth.validators');
const validate = require('../middleware/validate');
const protect = require('../middleware/auth');

const router = express.Router();

router.post('/register', validate(registerValidators), register);
router.post('/login', validate(loginValidators), login);
router.get('/me', protect, me);

module.exports = router;
