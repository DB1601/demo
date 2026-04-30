const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true },
  consumer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cropName: String,
    quantity: Number,
    unit: { type: String, default: 'kg' },
    pricePerKg: Number,
    subtotal: Number,
    image: { type: String, default: '' },
  }],
  totalAmount: { type: Number, required: true },
  deliveryFee: { type: Number, default: 30 },
  deliveryFeeBreakdown: {
    baseFee: { type: Number, default: 20 },
    distanceFee: { type: Number, default: 0 },
    surgeFee: { type: Number, default: 0 },
    distanceKm: { type: Number, default: 0 },
  },
  finalAmount: { type: Number, required: true },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'preparing', 'ready', 'picked', 'in_transit', 'delivered', 'cancelled'],
    default: 'pending'
  },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
  paymentMethod: { type: String, enum: ['cod', 'online'], default: 'cod' },
  paymentIntentId: String,
  deliveryAddress: {
    address: String,
    city: String,
    pincode: String,
    coordinates: { type: [Number], default: [0, 0] },
  },
  driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  placedByHelper: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  notes: { type: String, default: '' },
  estimatedDelivery: { type: Date },
  deliveredAt: { type: Date },
  cancelledAt: { type: Date },
  cancelReason: { type: String, default: '' },
  statusHistory: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    note: { type: String, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  }],
  rating: { type: Number, min: 1, max: 5 },
  review: { type: String, default: '' },
}, { timestamps: true });

orderSchema.pre('save', async function (next) {
  if (!this.orderNumber) {
    const count = await mongoose.model('Order').countDocuments();
    this.orderNumber = `FF${String(count + 1).padStart(6, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
