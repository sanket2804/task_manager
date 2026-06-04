const { body } = require('express-validator');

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
        .isIn(['high', 'medium', 'low']).withMessage('Select a valid priority.'),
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

const statusValidator = [
    body('status')
        .isIn(['created', 'pending', 'in-progress', 'completed', 'on-hold'])
        .withMessage('Select a valid status.'),
];

module.exports = {
    statusValidator,
    taskValidators,
};
