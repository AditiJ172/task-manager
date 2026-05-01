const express = require('express');
const { authenticate } = require('../middleware/auth');
const { createTask, getTasks, updateTask, deleteTask, getDashboard } = require('../controllers/taskController');

const router = express.Router();

router.use(authenticate);

router.get('/dashboard', getDashboard);
router.get('/project/:projectId', getTasks);
router.post('/project/:projectId', createTask);
router.put('/:taskId', updateTask);
router.delete('/:taskId', deleteTask);

module.exports = router;
