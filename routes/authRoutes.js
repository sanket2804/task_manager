const express = require('express');
const router = express.Router();

const { body } = require('express-validator');

const authController = require('../controllers/authController');

router.get('/register', authController.getRegister);

router.post('/register', [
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

router.get('/login', authController.getLogin);

router.post('/login', [
    body('email')
        .trim()
        .isEmail().withMessage('Enter a valid email address.'),
    body('password')
        .trim()
        .notEmpty()
        .withMessage('Password is required.'),
], authController.postLogin);

router.post('/logout', authController.logout);

router.get('/forgot-password', authController.forgotPassword);

router.post('/forgot-password', [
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

