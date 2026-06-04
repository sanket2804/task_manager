const { doubleCsrf } = require('csrf-csrf');

const isProduction = process.env.NODE_ENV === 'production';

const csrf = doubleCsrf({
    getSecret: () => process.env.SESSION_SECRET,
    getSessionIdentifier: (req) => req.session.id,
    cookieName: isProduction ? '__Host-psifi.x-csrf-token' : 'x-csrf-token',
    cookieOptions: {
        secure: isProduction,
        sameSite: 'strict',
        httpOnly: true,
        path: '/',
    },
    getCsrfTokenFromRequest: (req) => req.body._csrf,
    errorConfig: {
        statusCode: 403,
        message: 'Invalid CSRF token.',
        code: 'EBADCSRFTOKEN',
    },
});

module.exports = csrf;
