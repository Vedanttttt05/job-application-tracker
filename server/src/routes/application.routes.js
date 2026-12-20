const express = require('express');
const controller = require('../controllers/application.controller');
const {
  createValidators,
  updateValidators,
  listValidators,
} = require('../validators/application.validators');
const validate = require('../middleware/validate');
const protect = require('../middleware/auth');

const router = express.Router();

// Every application route requires a signed-in user.
router.use(protect);

router.post('/', validate(createValidators), controller.create);
router.get('/', validate(listValidators), controller.list);

// Must be registered before '/:id', otherwise "stats" is read as an id.
router.get('/stats', controller.stats);

router.get('/:id', controller.get);
router.patch('/:id', validate(updateValidators), controller.update);
router.delete('/:id', controller.remove);

module.exports = router;
