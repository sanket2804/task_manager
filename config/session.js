const session = require('express-session');
const MongoStore = require('connect-mongo');

const SESSION_TTL_SECONDS = 60 * 60 * 2;

const sessionMiddleware = session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
        mongoUrl: process.env.MONGO_URI,
        ttl: SESSION_TTL_SECONDS,
        autoRemove: 'native',
        crypto: {
            secret: process.env.SESSION_SECRET,
        },
    }),
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: SESSION_TTL_SECONDS * 1000,
    },
});

module.exports = sessionMiddleware;
