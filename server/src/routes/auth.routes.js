const express = require('express');
const { register, login } = require('../controllers/auth.controller');
const { registerValidators, loginValidators } = require('../validators/auth.validators');
const validate = require('../middleware/validate');

const router = express.Router();

router.post('/register', validate(registerValidators), register);
router.post('/login', validate(loginValidators), login);

module.exports = router;
