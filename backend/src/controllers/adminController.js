const User = require('../models/User');
const Task = require('../models/Task');
const { sendSuccess, sendError, sendPaginated } = require('../utils/apiResponse');
const logger = require('../utils/logger');

/**
 * @route   GET /api/v1/admin/users
 * @desc    Get all users (Admin only)
 */
const getAllUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, role, search } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (search) filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];

    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      User.countDocuments(filter),
    ]);

    return sendPaginated(res, { data: users, page, limit, total });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/v1/admin/users/:id
 */
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, { message: 'User not found', statusCode: 404 });
    return sendSuccess(res, { data: { user } });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/v1/admin/users/:id/role
 * @desc    Update user role
 */
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
      return sendError(res, { message: 'Invalid role. Must be user or admin', statusCode: 400 });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    );
    if (!user) return sendError(res, { message: 'User not found', statusCode: 404 });

    logger.info(`Admin ${req.user._id} changed user ${user._id} role to ${role}`);
    return sendSuccess(res, { message: `User role updated to ${role}`, data: { user } });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/v1/admin/users/:id/toggle-active
 * @desc    Activate/deactivate user
 */
const toggleUserActive = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, { message: 'User not found', statusCode: 404 });
    if (user._id.toString() === req.user._id.toString()) {
      return sendError(res, { message: 'Cannot deactivate your own account', statusCode: 400 });
    }

    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });

    return sendSuccess(res, {
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/v1/admin/users/:id
 */
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, { message: 'User not found', statusCode: 404 });
    if (user._id.toString() === req.user._id.toString()) {
      return sendError(res, { message: 'Cannot delete your own account', statusCode: 400 });
    }

    await Task.deleteMany({ owner: user._id });
    await User.findByIdAndDelete(user._id);

    logger.info(`Admin ${req.user._id} deleted user ${user._id}`);
    return sendSuccess(res, { message: 'User and their tasks deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/v1/admin/dashboard
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const [userStats, taskStats, recentUsers] = await Promise.all([
      User.aggregate([
        { $group: { _id: '$role', count: { $sum: 1 } } },
      ]),
      Task.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      User.find().sort({ createdAt: -1 }).limit(5).select('name email role createdAt'),
    ]);

    const stats = {
      users: {
        total: userStats.reduce((sum, s) => sum + s.count, 0),
        byRole: Object.fromEntries(userStats.map((s) => [s._id, s.count])),
      },
      tasks: {
        total: taskStats.reduce((sum, s) => sum + s.count, 0),
        byStatus: Object.fromEntries(taskStats.map((s) => [s._id, s.count])),
      },
      recentUsers,
    };

    return sendSuccess(res, { data: { stats } });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllUsers, getUserById, updateUserRole, toggleUserActive, deleteUser, getDashboardStats };
