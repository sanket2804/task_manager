const Task = require('../models/task');

const getUserTasks = (createdBy, options = {}) => {
    const query = Task.find({ createdBy }).sort({ createdAt: -1 });

    if (options.page && options.limit) {
        return query
            .skip((options.page - 1) * options.limit)
            .limit(options.limit);
    }

    if (options.limit) {
        return query.limit(options.limit);
    }

    return query;
};

const countUserTasks = (createdBy) => Task.countDocuments({ createdBy });

const createTask = (data) => Task.create(data);

const deleteUserTask = (id, createdBy) => Task.findOneAndDelete({ _id: id, createdBy });

const getUserTaskById = (id, createdBy) => Task.findOne({ _id: id, createdBy });

const updateUserTask = (id, createdBy, data) => (
    Task.findOneAndUpdate({ _id: id, createdBy }, data)
);

const updateUserTaskStatus = (id, createdBy, status) => (
    Task.findOneAndUpdate({ _id: id, createdBy }, { status })
);

const countAllTasks = () => Task.countDocuments();

const getAllTasks = (options = {}) => {
    const query = Task.find()
        .populate('createdBy', 'email')
        .sort({ createdAt: -1 });

    if (options.page && options.limit) {
        return query
            .skip((options.page - 1) * options.limit)
            .limit(options.limit);
    }

    return query;
};

module.exports = {
    countAllTasks,
    countUserTasks,
    createTask,
    deleteUserTask,
    getAllTasks,
    getUserTaskById,
    getUserTasks,
    updateUserTask,
    updateUserTaskStatus,
};
