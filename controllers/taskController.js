const { validationResult } = require('express-validator');

const taskService = require('../services/taskService');

const { mapValidationErrors } = require('../utils/validationHelpers');

const PER_PAGE = Number(process.env.PAGE_SIZE || 10);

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


const renderTaskEdit = (res, task, options = {}) => {
    return res.status(options.statusCode || 200).render('task/edit', {
        task,
        id: task._id,
        validationErrors: options.validationErrors || {},
        formErrors: options.formErrors || [],
    });
};

const forwardTaskError = (err, req, next, operation) => {
    err.context = {
        operation,
        userId: req.session?.user?._id,
        taskId: req.params?.id,
    };
    return next(err);
};

exports.getTask = async (req, res, next) => {
    try {
        const createdBy = req.session.user._id;
        const tasks = await taskService.getUserTasks(createdBy);
        return renderTaskIndex(res, tasks, { statusCode: 200 });
    } catch (err) {
        return forwardTaskError(err, req, next, 'getTask');
    }
};

exports.myTask = async (req, res, next) => {
    try {
        const createdBy = req.session.user._id;
        const currentPage = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const totalTasks = await taskService.countUserTasks(createdBy);
        const totalPages = Math.max(Math.ceil(totalTasks / PER_PAGE), 1);
        const safePage = currentPage > totalPages ? totalPages : currentPage;
        const tasks = await taskService.getUserTasks(createdBy, {
            page: safePage,
            limit: PER_PAGE,
        });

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
        return forwardTaskError(err, req, next, 'myTask');
    }
};

exports.addTask = async (req, res, next) => {
    try {
        const createdBy = req.session.user._id;
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            const tasks = await taskService.getUserTasks(createdBy);
            return renderTaskIndex(res, tasks, {
                statusCode: 422,
                oldInput: buildTaskInput(req.body),
                validationErrors: mapValidationErrors(errors),
                formErrors: errors.array().map((error) => error.msg),
            });
        }

        const { title, description, priority, status, startDate, endDate } = req.body;

        await taskService.createTask({ title, description, priority, status, startDate, endDate, createdBy });
        req.flash('success', 'Task created successfully.');
        return res.redirect(303, '/');
    } catch (err) {
        return forwardTaskError(err, req, next, 'addTask');
    }
};

exports.deleteTask = async (req, res, next) => {
    try {
        const id = req.params.id;
        const createdBy = req.session.user._id;
        const task = await taskService.deleteUserTask(id, createdBy);
        if (!task) {
            req.flash('error', 'Task not found.');
            return res.redirect(303, '/');
        }
        req.flash('success', 'Task deleted successfully.');
        return res.redirect(303, '/');
    } catch (err) {
        return forwardTaskError(err, req, next, 'deleteTask');
    }
};

exports.editTask = async (req, res, next) => {
    try {
        const id = req.params.id;
        const createdBy = req.session.user._id;
        const task = await taskService.getUserTaskById(id, createdBy);

        if (!task) {
            req.flash('error', 'Task not found.');
            return res.redirect(303, '/');
        }

        return renderTaskEdit(res, task, { statusCode: 200 });
    } catch (err) {
        return forwardTaskError(err, req, next, 'editTask');
    }
};

exports.updateTask = async (req, res, next) => {
    try {
        const id = req.params.id;
        const createdBy = req.session.user._id;
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            // Still need the task for the edit form — only fetch on validation failure
            const task = await taskService.getUserTaskById(id, createdBy);
            if (!task) {
                req.flash('error', 'Task not found.');
                return res.redirect(303, '/');
            }
            const taskForView = { ...task.toObject(), ...buildTaskInput(req.body) };
            return renderTaskEdit(res, taskForView, {
                statusCode: 422,
                validationErrors: mapValidationErrors(errors),
                formErrors: errors.array().map((e) => e.msg),
            });
        }

        const { title, description, priority, status, startDate, endDate } = req.body;
        const updatedTask = await taskService.updateUserTask(id, createdBy, {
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
        return forwardTaskError(err, req, next, 'updateTask');
    }
};

exports.updateStatus = async (req, res, next) => {
    try {
        const id = req.params.id;
        const createdBy = req.session.user._id;
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            req.flash('error', errors.array()[0].msg);
            return res.redirect(303, '/');
        }

        const task = await taskService.updateUserTaskStatus(id, createdBy, req.body.status);
        if (!task) {
            req.flash('error', 'Task not found.');
            return res.redirect(303, '/');
        }
        req.flash('success', 'Task status updated.');
        return res.redirect(303, '/');
    } catch (err) {
        return forwardTaskError(err, req, next, 'updateStatus');
    }
};

exports.allTask = async (req, res, next) => {
    try {
        const currentPage = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const totalTasks = await taskService.countAllTasks();
        const totalPages = Math.max(Math.ceil(totalTasks / PER_PAGE), 1);
        const safePage = currentPage > totalPages ? totalPages : currentPage;
        const tasks = await taskService.getAllTasks({
            page: safePage,
            limit: PER_PAGE,
        });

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
        return forwardTaskError(err, req, next, 'allTask');
    }
};
