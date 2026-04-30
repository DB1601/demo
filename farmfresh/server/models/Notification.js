const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { 
    type: String, 
    enum: ['order_new', 'order_status', 'delivery_update', 'bulk_order', 'payment', 'system', 'helper_link'],
    required: true 
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  read: { type: Boolean, default: false },
  readAt: { type: Date },
  link: { type: String, default: '' }, // frontend route to navigate to
  data: { type: mongoose.Schema.Types.Mixed, default: {} }, // extra data (orderId, etc.)
  icon: { type: String, default: '🔔' },
}, { timestamps: true });

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
