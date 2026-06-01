const mongoose = require('mongoose'); // Object Data Modeling (ODM) library for MongoDB and Node.js

const taskSchema = new mongoose.Schema({
    title : {
        type : String,
        required : true,
        trim: true,
    },
    description: {
        type: String,
        required: true,
        trim: true,
    },
    status: {
        type: String,
        enum: ['created', 'pending', 'in-progress', 'completed', 'on-hold'],
        default: 'created',
    },
    priority: {
        type: String,
        enum: ['high', 'low', 'midium'],
        default: 'midium',
        required: true,
    },
    startDate: {
        type: Date,
    },
    endDate: {
        type: Date,
    },
    createdBy: {
        type : String,
        required : true,
    },
},
{
    timestamps: true,
});

module.exports = mongoose.model('Task', taskSchema);
