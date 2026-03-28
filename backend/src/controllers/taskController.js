const Task = require('../models/Task');
const { sendSuccess, sendError, sendPaginated } = require('../utils/apiResponse');
const logger = require('../utils/logger');

/**
 * @route   GET /api/v1/tasks
 * @desc    Get all tasks (user sees own; admin sees all)
 */
const getTasks = async (req, res, next) => {
  try {
    const {
      page = 1, limit = 10, status, priority,
      sortBy = 'createdAt', sortOrder = 'desc', search,
    } = req.query;

    const filter = {};

    // Users see only their tasks; admins see all
    if (req.user.role !== 'admin') {
      filter.owner = req.user._id;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    // Full-text search
    if (search) {
      filter.$text = { $search: search };
    }

    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
    const skip = (page - 1) * limit;

    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .populate('owner', 'name email')
        .populate('assignedTo', 'name email')
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      Task.countDocuments(filter),
    ]);

    return sendPaginated(res, { data: tasks, page, limit, total });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/v1/tasks/:id
 * @desc    Get single task
 */
const getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('owner', 'name email')
      .populate('assignedTo', 'name email');

    if (!task) return sendError(res, { message: 'Task not found', statusCode: 404 });

    // Only owner or admin can access
    if (req.user.role !== 'admin' && task.owner._id.toString() !== req.user._id.toString()) {
      return sendError(res, { message: 'Not authorized to access this task', statusCode: 403 });
    }

    return sendSuccess(res, { data: { task } });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/v1/tasks
 * @desc    Create task
 */
const createTask = async (req, res, next) => {
  try {
    const taskData = { ...req.body, owner: req.user._id };
    const task = await Task.create(taskData);
    await task.populate('owner', 'name email');

    logger.info(`Task created: ${task._id} by user ${req.user._id}`);

    return sendSuccess(res, {
      message: 'Task created successfully',
      data: { task },
      statusCode: 201,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/v1/tasks/:id
 * @desc    Update task
 */
const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return sendError(res, { message: 'Task not found', statusCode: 404 });

    // Only owner or admin can update
    if (req.user.role !== 'admin' && task.owner.toString() !== req.user._id.toString()) {
      return sendError(res, { message: 'Not authorized to update this task', statusCode: 403 });
    }

    const allowedFields = ['title', 'description', 'status', 'priority', 'dueDate', 'tags', 'assignedTo'];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const updatedTask = await Task.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate('owner', 'name email').populate('assignedTo', 'name email');

    logger.info(`Task updated: ${task._id} by user ${req.user._id}`);

    return sendSuccess(res, { message: 'Task updated successfully', data: { task: updatedTask } });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/v1/tasks/:id
 * @desc    Delete task
 */
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return sendError(res, { message: 'Task not found', statusCode: 404 });

    if (req.user.role !== 'admin' && task.owner.toString() !== req.user._id.toString()) {
      return sendError(res, { message: 'Not authorized to delete this task', statusCode: 403 });
    }

    await Task.findByIdAndDelete(req.params.id);
    logger.info(`Task deleted: ${req.params.id} by user ${req.user._id}`);

    return sendSuccess(res, { message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/v1/tasks/stats
 * @desc    Get task statistics (admin only)
 */
const getTaskStats = async (req, res, next) => {
  try {
    const matchStage = req.user.role === 'admin' ? {} : { owner: req.user._id };

    const stats = await Task.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          todo: { $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0] } },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          highPriority: { $sum: { $cond: [{ $eq: ['$priority', 'high'] }, 1, 0] } },
          overdue: {
            $sum: {
              $cond: [
                { $and: [{ $lt: ['$dueDate', new Date()] }, { $ne: ['$status', 'completed'] }] },
                1, 0,
              ],
            },
          },
        },
      },
      { $project: { _id: 0 } },
    ]);

    return sendSuccess(res, { data: { stats: stats[0] || {} } });
  } catch (error) {
    next(error);
  }
};

module.exports = { getTasks, getTask, createTask, updateTask, deleteTask, getTaskStats };
