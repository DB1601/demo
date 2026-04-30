const mongoose = require('mongoose');

const pricingSettingsSchema = new mongoose.Schema({
  baseFee: { type: Number, default: 20 },          // ₹20 flat for 0–2 km
  perKmRate: { type: Number, default: 8 },          // ₹8 per km beyond 2 km
  surgeMultiplier: { type: Number, default: 1.0 },  // 1.0 = no surge
  freeDeliveryThreshold: { type: Number, default: 500 }, // free delivery if order > ₹500
  peakHours: {
    enabled: { type: Boolean, default: false },
    start: { type: Number, default: 8 },  // 8 AM
    end: { type: Number, default: 10 },   // 10 AM
    multiplier: { type: Number, default: 1.2 },
  },
  eveningPeak: {
    enabled: { type: Boolean, default: false },
    start: { type: Number, default: 17 }, // 5 PM
    end: { type: Number, default: 20 },   // 8 PM
    multiplier: { type: Number, default: 1.15 },
  },
  maxRadius: { type: Number, default: 5 },          // km
  platformCommission: { type: Number, default: 5 }, // 5%
  driverMinPayout: { type: Number, default: 15 },   // ₹15 min per delivery
  bulkSurcharge: { type: Number, default: 10 },     // ₹10 extra for large orders
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('PricingSettings', pricingSettingsSchema);
