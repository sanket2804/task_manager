const express = require('express');
const path = require('path');
const session = require('express-session');
const flash = require('connect-flash');
const csrf = require('csurf');

const app = express();

// DB Connection 
require('./models/db');

app.use(session({
    secret : 'Secret Key',  // string used to sign the session ID cookie
    resave: false, // prevents the session from being saved back
    saveUninitialized: false,
})); // sets up session management

const csrfProtection = csrf();

app.use(flash()); // Activate flash Middleware

// Use the middleware to parse JSON and form data
const bodyParser = require('body-parser');
app.use(bodyParser.urlencoded({extended: false}));

app.use(express.static(path.join(__dirname, 'public'))); // static files

app.use(csrfProtection);

// Express Middleware to take data from session 
app.use((req, res, next) => {
    res.locals.isLoggedIn = req.session.isLoggedIn || false;
    res.locals.currentUser = req.session.user || null;
    res.locals.csrfToken = req.csrfToken();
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

// Start Connecction on 3000 port
app.listen(3000, () => {
    console.log("Server Started on 3000");
});
