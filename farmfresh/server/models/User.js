const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
  email: { type: String, trim: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['farmer', 'consumer', 'driver', 'admin', 'helper'], required: true },
  avatar: { type: String, default: '' },
  location: {
    type: { type: String, default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] }, // [lng, lat]
    address: { type: String, default: '' },
    city: { type: String, default: '' },
    pincode: { type: String, default: '' },
  },
  rating: { type: Number, default: 4.5, min: 0, max: 5 },
  totalEarnings: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  isVerified: { type: Boolean, default: false },
  isApproved: { type: Boolean, default: true },
  // Farmer-specific
  farmDetails: {
    farmName: { type: String, default: '' },
    farmSize: { type: String, default: '' },
    farmLocation: { type: String, default: '' },
    crops: [String],
    description: { type: String, default: '' },
    bankAccount: { type: String, default: '' },
    upiId: { type: String, default: '' },
  },
  // Driver-specific
  vehicleDetails: {
    vehicleType: { type: String, default: '' },
    vehicleNumber: { type: String, default: '' },
    isAvailable: { type: Boolean, default: true },
  },
  // Helper-specific
  helperDetails: {
    serviceArea: { type: String, default: '' },
    organisation: { type: String, default: '' },
    experience: { type: String, default: '' },
    bio: { type: String, default: '' },
  },
  // Verification tracking
  verifiedAt: { type: Date, default: null },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  // Onboarding tracking
  helperOnboardedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  setupCompleted: { type: Boolean, default: false },
  setupCompletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  setupCompletedAt: { type: Date },
  preferredLanguage: { type: String, default: 'en', enum: ['en', 'hi', 'mr', 'te', 'ta', 'kn', 'gu', 'pa', 'bn'] },
  notificationCount: { type: Number, default: 0 },
}, { timestamps: true });

userSchema.index({ location: '2dsphere' });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
