const mongoose = require('mongoose'); // Object Data Modeling (ODM) library for MongoDB and Node.js

// User Schema
const userSchema = new mongoose.Schema({
    email: {
        type : String,
        required : true,
    },
    password: {
        type : String,
        required : true,
    },
    resetToken: {
        type: String,
    },
    resetTokenExpiration: {
        type: Date,
    },
},
{
    timestamps: true,
});

module.exports = mongoose.model('User', userSchema);
