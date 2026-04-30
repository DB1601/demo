const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  cropName: { type: String, required: true, trim: true },
  category: { 
    type: String, 
    enum: ['vegetables', 'fruits', 'grains', 'dairy', 'spices', 'herbs', 'pulses', 'nuts', 'other'], 
    required: true 
  },
  description: { type: String, default: '' },
  pricePerKg: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 0 },
  unit: { type: String, default: 'kg', enum: ['kg', 'g', 'litre', 'dozen', 'piece', 'bundle'] },
  minOrder: { type: Number, default: 0.5 },
  isOrganic: { type: Boolean, default: false },
  isAvailable: { type: Boolean, default: true },
  image: { type: String, default: '' },
  harvestDate: { type: Date, default: Date.now },
  expiryDate: { type: Date },
  soldQuantity: { type: Number, default: 0 },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    coordinates: { type: [Number], default: [0, 0] },
    address: { type: String, default: '' },
    city: { type: String, default: '' },
    pincode: { type: String, default: '' },
  },
  // Community / Bulk Order support
  orderType: { type: String, enum: ['normal', 'community', 'both'], default: 'normal' },
  communityPrice: { type: Number, default: 0 },
  communityTarget: { type: Number, default: 0 },
  tags: [String],
  rating: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
}, { timestamps: true });

productSchema.index({ location: '2dsphere' });
productSchema.index({ cropName: 'text', description: 'text' });

module.exports = mongoose.model('Product', productSchema);
