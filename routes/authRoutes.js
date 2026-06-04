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

const authController = require('../controllers/authController');
const {
    forgotPasswordValidators,
    loginValidators,
    registerValidators,
    setPasswordValidators,
} = require('../validators/authValidators');

router.get('/register', authController.getRegister);

router.post('/register', authLimiter, registerValidators, authController.postRegister);

router.get('/login', authLimiter, authController.getLogin);

router.post('/login', authLimiter, loginValidators, authController.postLogin);

router.post('/logout', authController.logout);

router.get('/forgot-password', authLimiter, authController.forgotPassword);

router.post('/forgot-password', authLimiter, forgotPasswordValidators, authController.postPassword);

router.get('/reset-password/:token', authController.resetPassword);

router.post('/set-password', setPasswordValidators, authController.setNewPassword);

module.exports = router;
