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
        enum: ['high', 'low', 'medium'],
        default: 'medium',
        required: true,
    },
    startDate: {
        type: Date,
    },
    endDate: {
        type: Date,
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true,
    },
},
{
    timestamps: true,
});

taskSchema.index({ createdBy: 1, createdAt: -1 });

module.exports = mongoose.model('Task', taskSchema);
