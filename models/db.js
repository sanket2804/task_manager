const mongoose = require('mongoose');
const logger = require('../utils/logger');

mongoose.connect(process.env.MONGO_URI, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    family: 4,
});

mongoose.connection.on('connected',    () => logger.info('MongoDB connected'));
mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
mongoose.connection.on('error',  (err) => logger.error({ err }, 'MongoDB error'));