const { body } = require('express-validator');

const emailValidator = () => body('email')
    .trim()
    .isEmail()
    .withMessage('Enter a valid email address.')
    .normalizeEmail();

const registerValidators = [
    emailValidator(),
    body('password')
        .trim()
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long.'),
];

const loginValidators = [
    body('email')
        .trim()
        .isEmail()
        .withMessage('Enter a valid email address.'),
    body('password')
        .trim()
        .notEmpty()
        .withMessage('Password is required.'),
];

const forgotPasswordValidators = [
    emailValidator(),
];

const setPasswordValidators = [
    body('password')
        .trim()
        .isLength({ min: 6 })
        .withMessage('New password must be at least 6 characters long.'),
];

module.exports = {
    forgotPasswordValidators,
    loginValidators,
    registerValidators,
    setPasswordValidators,
};
