const Notification = require('../models/Notification');
const { successResponse, errorResponse } = require('../utils/apiResponse');

/**
 * @desc    Get all notifications for user
 * @route   GET /api/notifications
 * @access  Private
 */
const getNotifications = async (req, res) => {
  try {
    const { limit = 30 } = req.query;
    const notifications = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    const unreadCount = await Notification.countDocuments({ user: req.user._id, read: false });

    return successResponse(res, { notifications, unreadCount }, 'Notifications fetched');
  } catch (error) {
    return errorResponse(res, 'Failed to fetch notifications', 500);
  }
};

/**
 * @desc    Mark a single notification as read
 * @route   PATCH /api/notifications/:id/read
 * @access  Private
 */
const markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { read: true },
      { new: true }
    );
    if (!notification) return errorResponse(res, 'Notification not found', 404);
    return successResponse(res, notification, 'Marked as read');
  } catch (error) {
    return errorResponse(res, 'Failed to update notification', 500);
  }
};

/**
 * @desc    Mark all notifications as read
 * @route   PATCH /api/notifications/read-all
 * @access  Private
 */
const markAllRead = async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
    return successResponse(res, {}, 'All notifications marked as read');
  } catch (error) {
    return errorResponse(res, 'Failed to update notifications', 500);
  }
};

/**
 * @desc    Delete a single notification
 * @route   DELETE /api/notifications/:id
 * @access  Private
 */
const deleteNotification = async (req, res) => {
  try {
    await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    return successResponse(res, {}, 'Notification deleted');
  } catch (error) {
    return errorResponse(res, 'Failed to delete notification', 500);
  }
};

// Helper to create and push a notification via socket
const createNotification = async (io, userId, { type, title, message, data = {} }) => {
  try {
    const notification = await Notification.create({ user: userId, type, title, message, data });
    if (io) {
      io.to(`user:${userId}`).emit('notification:new', notification);
    }
    return notification;
  } catch (err) {
    console.error('Failed to create notification:', err.message);
  }
};

module.exports = { getNotifications, markNotificationRead, markAllRead, deleteNotification, createNotification };
