const mongoose = require('mongoose');

const bulkOrderSchema = new mongoose.Schema({
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  cropName: { type: String, required: true },
  targetQuantity: { type: Number, required: true },
  currentQuantity: { type: Number, default: 0 },
  originalPrice: { type: Number, required: true },
  bulkPrice: { type: Number, required: true },
  savings: { type: Number, default: 0 },
  participants: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: String,
    quantity: Number,
    amountDue: Number,
    paid: { type: Boolean, default: false },
    paidAt: Date,
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    paymentIntentId: String,
    joinedAt: { type: Date, default: Date.now },
  }],
  maxParticipants: { type: Number, default: 20 },
  deadline: { type: Date, required: true },
  status: {
    type: String,
    enum: ['active', 'unlocked', 'in_progress', 'delivered', 'cancelled', 'expired'],
    default: 'active'
  },
  deliveryAddress: {
    address: String,
    city: String,
    pincode: String,
    coordinates: { type: [Number], default: [0, 0] },
  },
  scheduledDelivery: { type: Date },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  image: { type: String, default: '' },
  description: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('BulkOrder', bulkOrderSchema);
