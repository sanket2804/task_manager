const express = require('express');
const path = require('path');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const flash = require('connect-flash');
const { doubleCsrf } = require('csrf-csrf');
require('dotenv').config();

const app = express();

const helmet = require('helmet');
app.use(helmet());

// DB Connection 
require('./models/db');

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60 * 2,
    },
}));

app.use(cookieParser());

const isProduction = process.env.NODE_ENV === 'production';

const { generateCsrfToken, doubleCsrfProtection } = doubleCsrf({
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


app.use(flash()); // Activate flash Middleware

// Use the middleware to parse JSON and form data
app.use(express.urlencoded({ extended: false }));

app.use(express.static(path.join(__dirname, 'public'))); // static files

app.use(doubleCsrfProtection);

// Express Middleware to take data from session 
app.use((req, res, next) => {
    res.locals.isLoggedIn = req.session.isLoggedIn || false;
    res.locals.currentUser = req.session.user || null;
    res.locals.csrfToken = generateCsrfToken(req, res);
    res.locals.flashSuccess = req.flash('success');
    res.locals.flashError = req.flash('error');
    res.locals.flashInfo = req.flash('info');
    next();
}); 

// Custom Routes
const taskRoutes = require('./routes/taskRoutes');
const authRoutes = require('./routes/authRoutes');

// View Engine
app.set('view engine', 'ejs');
app.set('views', 'views'); // directory of template files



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

// 404
app.use((req, res) => {
    res.status(404).render('error', { message: 'Page not found.' });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error(err);
    if (err.code === 'EBADCSRFTOKEN') {
        return res.status(403).send('Invalid CSRF token.');
    }
    res.status(500).render('error', { message: 'Something went wrong. Please try again.' });
});

// Start Connecction on 3000 port
app.listen(3000, () => {
    console.log("Server Started on 3000");
});
