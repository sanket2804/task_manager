const express = require('express');
const router = express.Router();

const rateLimit = require('express-rate-limit');

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20,
    message: 'Too many attempts, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
});

const { body } = require('express-validator');

const authController = require('../controllers/authController');

router.get('/register', authController.getRegister);

router.post('/register', authLimiter, [
    body('email')
        .trim()
        .isEmail()
        .withMessage('Enter a valid email address.')
        .normalizeEmail(),
    body('password')
        .trim()
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long.'),
], authController.postRegister);

router.get('/login', authLimiter, authController.getLogin);

router.post('/login', authLimiter, [
    body('email')
        .trim()
        .isEmail().withMessage('Enter a valid email address.'),
    body('password')
        .trim()
        .notEmpty()
        .withMessage('Password is required.'),
], authController.postLogin);

router.post('/logout', authController.logout);

router.get('/forgot-password', authLimiter, authController.forgotPassword);

router.post('/forgot-password', authLimiter, [
    body('email')
        .trim()
        .isEmail()
        .withMessage('Enter a valid email address.')
        .normalizeEmail(),
], authController.postPassword);

router.get('/reset-password/:token', authController.resetPassword);

router.post('/set-password', [
    body('password')
        .trim()
        .isLength({ min: 6 })
        .withMessage('New password must be at least 6 characters long.'),
], authController.setNewPassword);

module.exports = router;

