const { validationResult } = require('express-validator');

const Task = require('../models/task');

const mapValidationErrors = (errors) => {
    return errors.array().reduce((acc, error) => {
        if (!acc[error.path]) {
            acc[error.path] = error.msg;
        }
        return acc;
    }, {});
};

const buildTaskInput = (body = {}) => ({
    title: body.title || '',
    description: body.description || '',
    priority: body.priority || '',
    status: body.status || 'created',
    startDate: body.startDate || '',
    endDate: body.endDate || '',
});

const renderTaskIndex = (res, tasks, options = {}) => {
    return res.status(options.statusCode || 200).render('index', {
        tasks,
        oldInput: options.oldInput || buildTaskInput(),
        validationErrors: options.validationErrors || {},
        formErrors: options.formErrors || [],
    });
};

const renderMyTask = (res, tasks, options = {}) => {
    return res.status(options.statusCode || 200).render('task/myTask', {
        tasks,
        validationErrors: options.validationErrors || {},
        formErrors: options.formErrors || [],
    });
};

const renderTaskEdit = (res, task, options = {}) => {
    return res.status(options.statusCode || 200).render('task/edit', {
        task,
        id: task._id,
        validationErrors: options.validationErrors || {},
        formErrors: options.formErrors || [],
    });
};

exports.getTask = async (req, res, next) => {
    try {
        const createdBy = req.session.user.email;
        const tasks = await Task.find({ createdBy }).sort({ createdAt: -1 });
        return renderTaskIndex(res, tasks, { statusCode: 200 });
    } catch (err) {
        console.log(err);
        req.flash('error', 'Unable to load tasks right now.');
        return res.redirect(303, '/login');
    }
};

exports.myTask = async (req, res, next) => {
    try {
        const createdBy = req.session.user.email;
        const perPage = 2;
        const currentPage = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const totalTasks = await Task.countDocuments({ createdBy });
        const totalPages = Math.max(Math.ceil(totalTasks / perPage), 1);
        const safePage = currentPage > totalPages ? totalPages : currentPage;
        const tasks = await Task.find({ createdBy })
            .sort({ createdAt: -1 })
            .skip((safePage - 1) * perPage)
            .limit(perPage);

        return res.status(200).render('task/myTask', {
            tasks,
            totalTasks,
            currentPage: safePage,
            totalPages,
            hasPreviousPage: safePage > 1,
            hasNextPage: safePage < totalPages,
            previousPage: safePage - 1,
            nextPage: safePage + 1,
        });
    } catch (err) {
        console.log(err);
        req.flash('error', 'Unable to load tasks right now.');
        return res.redirect(303, '/login');
    }
};

exports.addTask = async (req, res, next) => {
    try {
        const createdBy = req.session.user.email;
        const tasks = await Task.find({ createdBy }).sort({ createdAt: -1 });
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return renderTaskIndex(res, tasks, {
                statusCode: 422,
                oldInput: buildTaskInput(req.body),
                validationErrors: mapValidationErrors(errors),
                formErrors: errors.array().map((error) => error.msg),
            });
        }

        const { title, description, priority, status, startDate, endDate } = req.body;

        await Task.create({ title, description, priority, status, startDate, endDate, createdBy });
        req.flash('success', 'Task created successfully.');
        return res.redirect(303, '/');
    } catch (err) {
        console.log(err);
        req.flash('error', 'Unable to create task right now.');
        return res.redirect(303, '/');
    }
};

exports.deleteTask = async (req, res, next) => {
    try {
        const id = req.params.id;
        const createdBy = req.session.user.email;
        const task = await Task.findOneAndDelete({ _id: id, createdBy });
        if (!task) {
            req.flash('error', 'Task not found.');
            return res.redirect(303, '/');
        }
        req.flash('success', 'Task deleted successfully.');
        return res.redirect(303, '/');
    } catch (err) {
        console.log(err);
        req.flash('error', 'Unable to delete task right now.');
        return res.redirect(303, '/');
    }
};

exports.editTask = async (req, res, next) => {
    try {
        const id = req.params.id;
        const createdBy = req.session.user.email;
        const task = await Task.findOne({ _id: id, createdBy });

        if (!task) {
            req.flash('error', 'Task not found.');
            return res.redirect(303, '/');
        }

        return renderTaskEdit(res, task, { statusCode: 200 });
    } catch (err) {
        console.log(err);
        req.flash('error', 'Unable to open task right now.');
        return res.redirect(303, '/');
    }
};

exports.updateTask = async (req, res, next) => {
    try {
        const id = req.params.id;
        const createdBy = req.session.user.email;
        const task = await Task.findOne({ _id: id, createdBy });

        if (!task) {
            req.flash('error', 'Task not found.');
            return res.redirect(303, '/');
        }

        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            const taskForView = {
                ...task.toObject(),
                ...buildTaskInput(req.body),
            };

            return renderTaskEdit(res, taskForView, {
                statusCode: 422,
                validationErrors: mapValidationErrors(errors),
                formErrors: errors.array().map((error) => error.msg),
            });
        }

        const { title, description, priority, status, startDate, endDate } = req.body;

        const updatedTask = await Task.findOneAndUpdate({ _id: id, createdBy }, {
            title,
            description,
            priority,
            status,
            startDate,
            endDate,
        });
        if (!updatedTask) {
            req.flash('error', 'Task not found.');
            return res.redirect(303, '/');
        }
        req.flash('success', 'Task updated successfully.');
        return res.redirect(303, '/');
    } catch (err) {
        console.log(err);
        req.flash('error', 'Unable to update task right now.');
        return res.redirect(303, '/');
    }
};

exports.updateStatus = async (req, res, next) => {
    try {
        const id = req.params.id;
        const createdBy = req.session.user.email;
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            req.flash('error', errors.array()[0].msg);
            return res.redirect(303, '/');
        }

        const task = await Task.findOneAndUpdate({ _id: id, createdBy }, {
            status: req.body.status,
        });
        if (!task) {
            req.flash('error', 'Task not found.');
            return res.redirect(303, '/');
        }
        req.flash('success', 'Task status updated.');
        return res.redirect(303, '/');
    } catch (err) {
        console.log(err);
        req.flash('error', 'Unable to update task status right now.');
        return res.redirect(303, '/');
    }
};

exports.allTask = async (req, res, next) => {
    try {
        const perPage = 2;
        const currentPage = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const totalTasks = await Task.countDocuments();
        const totalPages = Math.max(Math.ceil(totalTasks / perPage), 1);
        const safePage = currentPage > totalPages ? totalPages : currentPage;
        const tasks = await Task.find()
            .sort({ createdAt: -1 })
            .skip((safePage - 1) * perPage)
            .limit(perPage);

        return res.status(200).render('task/allTask', {
            tasks,
            totalTasks,
            currentPage: safePage,
            totalPages,
            hasPreviousPage: safePage > 1,
            hasNextPage: safePage < totalPages,
            previousPage: safePage - 1,
            nextPage: safePage + 1,
        });
    } catch (err) {
        console.log(err);
        req.flash('error', 'Unable to load all tasks right now.');
        return res.redirect(303, '/');
    }
};
