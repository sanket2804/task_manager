const crypto = require('crypto');
const { promisify } = require('util');

const bcrypt = require('bcryptjs');

const mailer = require('../config/mailer');
const User = require('../models/user');

const BCRYPT_ROUNDS = 12;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

const randomBytesAsync = promisify(crypto.randomBytes);

const registerUser = async (email, password) => {
    const existingUser = await User.findOne({ email });

    if (existingUser) {
        return null;
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
    return User.create({
        email,
        password: hashedPassword,
    });
};

const verifyCredentials = async (email, password) => {
    const user = await User.findOne({ email });
    const isMatch = user ? await bcrypt.compare(password, user.password) : false;

    if (!user || !isMatch) {
        return null;
    }

    return user;
};

const sendRegistrationEmail = (email) => mailer.send({
    to: email,
    from: process.env.EMAIL_FROM,
    subject: 'Hello from Taskmodule.com',
    text: 'Hello',
    html: '<strong>Register Successfully</strong>',
});

const createPasswordReset = async (email) => {
    const user = await User.findOne({ email });

    if (!user) {
        return null;
    }

    const buffer = await randomBytesAsync(32);
    const token = buffer.toString('hex');

    user.resetToken = token;
    user.resetTokenExpiration = Date.now() + RESET_TOKEN_TTL_MS;
    await user.save();

    await mailer.send({
        to: email,
        from: process.env.EMAIL_FROM,
        subject: 'Password reset',
        html: `
            <p>You requested a password reset</p>
            <p>Click this <a href="${process.env.APP_BASE_URL}/reset-password/${token}">link</a> to set a new password.</p>
        `,
    });

    return token;
};

const getResetPasswordUser = (token) => User.findOne({
    resetToken: token,
    resetTokenExpiration: { $gt: Date.now() },
});

const resetPassword = async ({ password, token, userId }) => {
    const user = await User.findOne({
        _id: userId,
        resetToken: token,
        resetTokenExpiration: { $gt: Date.now() },
    });

    if (!user) {
        return null;
    }

    user.password = await bcrypt.hash(password, BCRYPT_ROUNDS);
    user.resetToken = undefined;
    user.resetTokenExpiration = undefined;
    await user.save();

    return user;
};

module.exports = {
    createPasswordReset,
    getResetPasswordUser,
    registerUser,
    resetPassword,
    sendRegistrationEmail,
    verifyCredentials,
};
