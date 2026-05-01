const express = require('express');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { getUsers, updateUserRole } = require('../controllers/userController');

const router = express.Router();

router.use(authenticate);
router.get('/', getUsers);
router.put('/:id/role', requireAdmin, updateUserRole);

module.exports = router;
