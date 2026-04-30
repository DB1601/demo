const Notification = require('../models/Notification');

/**
 * Create and emit a notification
 */
exports.createNotification = async (io, { userId, type, title, message, link = '', data = {}, icon = '🔔' }) => {
  try {
    const notification = await Notification.create({ user: userId, type, title, message, link, data, icon });
    if (io) {
      io.to(`user_${userId}`).emit('notification:new', notification);
    }
    return notification;
  } catch (err) {
    console.error('Notification error:', err.message);
  }
};
