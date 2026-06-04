require('dotenv').config();

const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const flash = require('connect-flash');
const helmet = require('helmet');
const mongoose = require('mongoose');
const pinoHttp = require('pino-http');

require('./models/db');

const logger = require('./utils/logger');
const sessionMiddleware = require('./config/session');
const { doubleCsrfProtection, generateCsrfToken } = require('./config/csrf');
const taskRoutes = require('./routes/taskRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();

app.set('view engine', 'ejs');
app.set('views', 'views');

app.use(helmet());
app.use(pinoHttp({ logger }));
app.use(cookieParser());
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public'), {
    maxAge: '7d',
    etag: true,
}));

app.get('/health', (req, res) => {
    const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    const dbState = mongoose.connection.readyState;
    const healthy = dbState === 1;

    return res.status(healthy ? 200 : 503).json({
        status: healthy ? 'ok' : 'degraded',
        db: states[dbState] || 'unknown',
        uptime: process.uptime(),
    });
});

app.use(sessionMiddleware);
app.use(flash());
app.use(doubleCsrfProtection);

app.use((req, res, next) => {
    res.locals.isLoggedIn = !!req.session.user;
    res.locals.currentUser = req.session.user || null;
    res.locals.csrfToken = generateCsrfToken(req, res);
    res.locals.flashSuccess = req.flash('success');
    res.locals.flashError = req.flash('error');
    res.locals.flashInfo = req.flash('info');
    next();
});

app.use(taskRoutes);
app.use(authRoutes);

app.use((err, req, res, next) => {
    if (err && err.code === 'EBADCSRFTOKEN') {
        req.flash('error', 'Your form expired or is invalid. Please try again.');
        const redirectTarget = req.get('referer') || '/login';
        return res.redirect(303, redirectTarget);
    }

    return next(err);
});

app.use((req, res) => {
    res.status(404).render('error', { message: 'Page not found.' });
});

app.use((err, req, res, next) => {
    logger.error({
        err,
        route: req.path,
        method: req.method,
        userId: req.session?.user?._id,
        ...(err.context || {}),
    }, 'Unhandled server error');

    if (err.code === 'EBADCSRFTOKEN') {
        return res.status(403).send('Invalid CSRF token.');
    }

    return res.status(500).render('error', { message: 'Something went wrong. Please try again.' });
});

module.exports = app;
