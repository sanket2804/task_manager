const express = require('express');
const router = express.Router();
const { body } = require('express-validator');

const isAuth = require('../middleware/isAuth');
const taskController = require('../controllers/taskController');

const taskValidators = [
    body('title')
        .trim()
        .notEmpty().withMessage('Title is required.')
        .isString().withMessage('Title must be string.')
        .isLength({ max: 120 }).withMessage('Title must be 120 characters or fewer.'),
    body('description')
        .trim()
        .notEmpty().withMessage('Description is required.')
        .isString().withMessage('Description must be string.')
        .isLength({ max: 1000 }).withMessage('Description must be 1000 characters or fewer.'),
    body('priority')
        .isIn(['high', 'midium', 'low']).withMessage('Select a valid priority.'),
    body('status')
        .isIn(['created', 'pending', 'in-progress', 'completed', 'on-hold']).withMessage('Select a valid status.'),
    body('startDate')
        .optional({ values: 'falsy' })
        .isDate()
        .withMessage('Start date must be a valid date.'),
    body('endDate')
        .optional({ values: 'falsy' })
        .isDate()
        .withMessage('End date must be a valid date.')
        .custom((value, { req }) => {
            if (value && req.body.startDate && value < req.body.startDate) {
                throw new Error('End date must be after start date.');
            }
            return true;
        }),
];

router.get('/', isAuth, taskController.getTask);

router.get('/all-task', isAuth, taskController.allTask);

router.get('/my-task', isAuth, taskController.myTask);

router.post('/add-task', isAuth, taskValidators, taskController.addTask);

router.post('/delete-task/:id', isAuth, taskController.deleteTask);

router.post('/edit-task/:id', isAuth, taskController.editTask);

router.post('/update-task/:id', isAuth, taskValidators, taskController.updateTask);

router.post('/update-status/:id', isAuth, [
    body('status')
        .isIn(['created', 'pending', 'in-progress', 'completed', 'on-hold'])
        .withMessage('Select a valid status.'),
], taskController.updateStatus);

module.exports = router;
