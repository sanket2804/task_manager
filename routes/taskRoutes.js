const express = require('express');
const router = express.Router();

const isAuth = require('../middleware/isAuth');
const taskController = require('../controllers/taskController');
const { statusValidator, taskValidators } = require('../validators/taskValidators');

router.get('/', isAuth, taskController.getTask);

router.get('/all-task', isAuth, taskController.allTask);

router.get('/my-task', isAuth, taskController.myTask);

router.post('/add-task', isAuth, taskValidators, taskController.addTask);

router.post('/delete-task/:id', isAuth, taskController.deleteTask);

router.post('/edit-task/:id', isAuth, taskController.editTask);

router.post('/update-task/:id', isAuth, taskValidators, taskController.updateTask);

router.post('/update-status/:id', isAuth, statusValidator, taskController.updateStatus);

module.exports = router;
