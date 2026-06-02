const crypto = require('crypto');
const { promisify } = require('util');

const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');
const sgMail = require('@sendgrid/mail');

const logger = require('../utils/logger');

const User = require('../models/user');

sgMail.setApiKey(process.env.SGAPIKEY);

const randomBytesAsync = promisify(crypto.randomBytes);

const { mapValidationErrors } = require('../utils/validationHelpers');

const BCRYPT_ROUNDS = 12;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

const renderRegister = (res, options = {}) => {
    return res.status(options.statusCode || 200).render('auth/register', {
        oldInput: options.oldInput || { email: '', password: '' },
        validationErrors: options.validationErrors || {},
        formErrors: options.formErrors || [],
    });
};

const renderLogin = (res, options = {}) => {
    return res.status(options.statusCode || 200).render('auth/login', {
        oldInput: options.oldInput || { email: '', password: '' },
        validationErrors: options.validationErrors || {},
        formErrors: options.formErrors || [],
    });
};

const renderForgotPassword = (res, options = {}) => {
    return res.status(options.statusCode || 200).render('auth/forgotPassword', {
        oldInput: options.oldInput || { email: '' },
        validationErrors: options.validationErrors || {},
        formErrors: options.formErrors || [],
    });
};

const renderNewPassword = (res, options = {}) => {
    return res.status(options.statusCode || 200).render('auth/newPassword', {
        userId: options.userId,
        token: options.token,
        oldInput: options.oldInput || { password: '' },
        validationErrors: options.validationErrors || {},
        formErrors: options.formErrors || [],
    });
};

exports.getRegister = (req, res) => {
    return renderRegister(res, { statusCode: 200 });
};

exports.postRegister = async (req, res) => {
    try {
        const { email, password } = req.body;
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return renderRegister(res, {
                statusCode: 422,
                oldInput: { email, password },
                validationErrors: mapValidationErrors(errors),
                formErrors: errors.array().map((error) => error.msg),
            });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return renderRegister(res, {
                statusCode: 409,
                oldInput: { email, password: '' },
                validationErrors: { email: 'Email is already registered.' },
                formErrors: ['Email is already registered.'],
            });
        }

        const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

        await User.create({
            email,
            password: hashedPassword,
        });

        req.flash('success', 'Registration successful. You can now log in.');

        const msg = {
            to: email,
            from: process.env.EMAIL_FROM,
            subject: 'Hello from Taskmodule.com',
            text: 'Hello',
            html: '<strong>Register Successfully</strong>',
        };

        sgMail.send(msg)
            .then(() => console.log('Email sent successfully via SDK'))
            .catch((err) => console.error(err.response ? err.response.body : err));

        return res.redirect(303, '/login');
    } catch (err) {
        logger.error({ err }, 'Failed to Register');
        req.flash('error', 'Unable to register right now. Please try again.');
        return res.redirect(303, '/register');
    }
};

exports.getLogin = (req, res) => {
    return renderLogin(res, { statusCode: 200 });
};

exports.postLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return renderLogin(res, {
                statusCode: 422,
                oldInput: { email: email, password: '' },
                validationErrors: mapValidationErrors(errors),
                formErrors: errors.array().map((error) => error.msg),
            });
        }

        const user = await User.findOne({ email });
        const isMatch = user ? await bcrypt.compare(password, user.password) : false;

        if (!user || !isMatch) {
            return renderLogin(res, {
                statusCode: 401,
                oldInput: { email, password: '' },
                validationErrors: { email: 'Invalid email or password.' },
                formErrors: ['Invalid email or password.'],
            });
        }

        req.session.regenerate((err) => {
            if (err) {
                req.flash('error', 'Unable to log in right now. Please try again.');
                return res.redirect(303, '/login');
            }
            req.session.isLoggedIn = true;
            req.session.user = { _id: user._id, email: user.email };
            req.flash('success', 'Logged in successfully.');
            return res.redirect(303, '/');
        });
    } catch (err) {
        logger.error({ err }, 'Unable to log in');
        req.flash('error', 'Unable to log in right now. Please try again.');
        return res.redirect(303, '/login');
    }
};

exports.logout = (req, res) => {
    req.session.destroy(() => {
        res.redirect(303, '/login');
    });
};

exports.forgotPassword = (req, res) => {
    return renderForgotPassword(res, { statusCode: 200 });
};

exports.postPassword = async (req, res) => {
    try {
        const { email } = req.body;
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return renderForgotPassword(res, {
                statusCode: 422,
                oldInput: { email },
                validationErrors: mapValidationErrors(errors),
                formErrors: errors.array().map((error) => error.msg),
            });
        }

        const buffer = await randomBytesAsync(32);
        const token = buffer.toString('hex');

        const user = await User.findOne({ email });
        if (!user) {
            return renderForgotPassword(res, {
                statusCode: 404,
                oldInput: { email },
                validationErrors: { email: 'Email ID not found.' },
                formErrors: ['Email ID not found.'],
            });
        }

        user.resetToken = token;
        user.resetTokenExpiration = Date.now() + RESET_TOKEN_TTL_MS;
        await user.save();

        const msg = {
            to: email,
            from: process.env.EMAIL_FROM,
            subject: 'Password reset',
            html: `
                <p>You requested a password reset</p>
                <p>Click this <a href="${process.env.APP_BASE_URL}/reset-password/${token}">link</a> to set a new password.</p>
            `,
        };

        await sgMail.send(msg);
        req.flash('success', 'Password reset link sent to your email.');
        return res.redirect(303, '/login');
    } catch (err) {
        logger.error({ err }, 'Unable to send reset link');
        req.flash('error', 'Unable to send reset link right now. Please try again.');
        return res.redirect(303, '/forgot-password');
    }
};

exports.resetPassword = async (req, res) => {
    try {
        const token = req.params.token;
        const user = await User.findOne({
            resetToken: token,
            resetTokenExpiration: { $gt: Date.now() },
        });

        if (!user) {
            req.flash('error', 'Password reset link is invalid or expired.');
            return res.redirect(303, '/login');
        }

        return renderNewPassword(res, {
            statusCode: 200,
            userId: user._id.toString(),
            token,
        });
    } catch (err) {
        logger.error({ err }, 'Unable to open reset password page.');
        req.flash('error', 'Unable to open reset password page.');
        return res.redirect(303, '/forgot-password');
    }
};


exports.setNewPassword = async (req, res) => {
    try {
        const { password, userId, token } = req.body;
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return renderNewPassword(res, {
                statusCode: 422,
                userId,
                token,
                oldInput: { password: '' },
                validationErrors: mapValidationErrors(errors),
                formErrors: errors.array().map((error) => error.msg),
            });
        }

        const user = await User.findOne({
            _id: userId,
            resetToken: token,
            resetTokenExpiration: { $gt: Date.now() },
        });

        if (!user) {
            req.flash('error', 'Password reset link is invalid or expired.');
            return res.redirect(303, '/login');
        }

        const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

        user.password = hashedPassword;
        user.resetToken = undefined;
        user.resetTokenExpiration = undefined;
        await user.save();

        req.flash('success', 'Password updated successfully. Please log in.');
        return res.redirect(303, '/login');
    } catch (err) {
        logger.error({ err }, 'Unable to reset password right now.');
        req.flash('error', 'Unable to reset password right now. Please try again.');
        return res.redirect(303, '/forgot-password');
    }
};
