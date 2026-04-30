const express = require('express');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const OTP = require('../models/OTP');
const { protect } = require('../middleware/auth');
const { verifyFirebaseToken } = require('../config/firebase');

const router = express.Router();

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

// Generate a 6-digit OTP
const generateOTP = () => String(Math.floor(100000 + Math.random() * 900000));

// SMS sender — uses Fast2SMS if API key is set, otherwise logs OTP to console (demo mode)
const sendSMS = async (phone, otp) => {
  const apiKey = process.env.FAST2SMS_API_KEY;

  // No API key — demo mode, just log to console
  if (!apiKey || apiKey === 'your_fast2sms_key_here') {
    console.log(`\n📱 OTP for ${phone}: [ ${otp} ]  (expires in 10 min)\n`);
    return true;
  }

  // Fast2SMS real SMS
  try {
    const res = await axios.get('https://www.fast2sms.com/dev/bulkV2', {
      params: { authorization: apiKey, variables_values: otp, route: 'otp', numbers: phone },
      headers: { 'cache-control': 'no-cache' },
      timeout: 8000,
    });
    if (res.data?.return === true) {
      console.log(`✅ SMS sent to ${phone}`);
      return true;
    }
    console.error('Fast2SMS error:', res.data);
    return false;
  } catch (err) {
    console.error('Fast2SMS failed:', err.message);
    // Fallback to console so OTP still works
    console.log(`\n📱 OTP for ${phone}: [ ${otp} ]  (SMS failed, using console)\n`);
    return false;
  }
};

// POST /api/auth/send-otp
router.post('/send-otp', async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone || phone.length !== 10) return res.status(400).json({ message: 'Valid 10-digit phone number required' });

    // Delete any existing OTPs for this phone
    await OTP.deleteMany({ phone });

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await OTP.create({ phone, otp, expiresAt });
    await sendSMS(phone, otp);

    res.json({
      message: 'OTP sent successfully',
      // Only expose OTP in non-production for demo purposes
      ...(process.env.NODE_ENV !== 'production' && { demoOtp: otp }),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/verify-otp  — verify OTP and complete login
router.post('/verify-otp', async (req, res) => {
  try {
    const { phone, password, otp } = req.body;
    if (!phone || !otp) return res.status(400).json({ message: 'Phone and OTP are required' });

    const otpRecord = await OTP.findOne({ phone, verified: false });
    if (!otpRecord) return res.status(400).json({ message: 'OTP not found. Please request a new one.' });
    if (new Date() > otpRecord.expiresAt) {
      await OTP.deleteOne({ _id: otpRecord._id });
      return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
    }
    if (otpRecord.otp !== otp) return res.status(400).json({ message: 'Invalid OTP. Please try again.' });

    // Mark OTP as used
    await OTP.deleteOne({ _id: otpRecord._id });

    // Now verify password and log in
    const user = await User.findOne({ phone });
    if (!user) return res.status(401).json({ message: 'Account not found' });
    if (!user.isActive) return res.status(403).json({ message: 'Account is disabled' });

    if (password) {
      const isMatch = await user.comparePassword(password);
      if (!isMatch) return res.status(401).json({ message: 'Invalid password' });
    }

    const token = signToken(user._id);
    res.json({ ...user.toJSON(), token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, phone, password, role, email } = req.body;
    if (!name || !phone || !password || !role) {
      return res.status(400).json({ message: 'Name, phone, password, and role are required' });
    }
    const exists = await User.findOne({ phone });
    if (exists) return res.status(400).json({ message: 'Phone number already registered' });

    const user = await User.create({ name, phone, password, role, email: email || '' });
    const token = signToken(user._id);
    res.status(201).json({ ...user.toJSON(), token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { phone, password } = req.body;
    if (!phone || !password) return res.status(400).json({ message: 'Phone and password required' });

    const user = await User.findOne({ phone });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });
    if (!user.isActive) return res.status(403).json({ message: 'Account is disabled' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    const token = signToken(user._id);
    res.json({ ...user.toJSON(), token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json(req.user.toJSON());
});

// PUT /api/auth/update-location
router.put('/update-location', protect, async (req, res) => {
  try {
    const { lat, lng, address, city } = req.body;
    await User.findByIdAndUpdate(req.user._id, {
      'location.coordinates': [lng, lat],
      'location.address': address || req.user.location.address,
      'location.city': city || req.user.location.city,
    });
    res.json({ message: 'Location updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/auth/profile
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, email, farmDetails, vehicleDetails, helperDetails, avatar } = req.body;
    const updates = {};
    if (name) updates.name = name;
    if (email) updates.email = email;
    if (avatar) updates.avatar = avatar;
    if (farmDetails) updates.farmDetails = { ...req.user.farmDetails?.toObject?.() || {}, ...farmDetails };
    if (vehicleDetails) updates.vehicleDetails = { ...req.user.vehicleDetails?.toObject?.() || {}, ...vehicleDetails };
    if (helperDetails) updates.helperDetails = { ...req.user.helperDetails?.toObject?.() || {}, ...helperDetails };

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
    res.json(user.toJSON());
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/onboard-farmer — Helper registers a new farmer
const { protect: _protect, authorize } = require('../middleware/auth');
router.post('/onboard-farmer', _protect, authorize('helper', 'admin'), async (req, res) => {
  try {
    const {
      name, phone, password, email,
      farmName, farmSize, farmLocation, crops, description,
      lat, lng, city, address,
    } = req.body;

    if (!name || !phone || !password) {
      return res.status(400).json({ message: 'Name, phone and password are required' });
    }

    const exists = await User.findOne({ phone });
    if (exists) return res.status(400).json({ message: 'Phone number already registered' });

    const farmer = await User.create({
      name,
      phone,
      password,
      email: email || '',
      role: 'farmer',
      isVerified: false,
      helperOnboardedBy: req.user._id,
      location: {
        type: 'Point',
        coordinates: [parseFloat(lng) || 0, parseFloat(lat) || 0],
        address: address || '',
        city: city || '',
      },
      farmDetails: {
        farmName: farmName || `${name}'s Farm`,
        farmSize: farmSize || '',
        crops: crops || [],
        description: description || '',
        farmLocation: farmLocation || city || '',
      },
    });

    res.status(201).json({
      message: 'Farmer registered successfully!',
      farmer: {
        _id: farmer._id,
        name: farmer.name,
        phone: farmer.phone,
        role: farmer.role,
        farmDetails: farmer.farmDetails,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/firebase-login — Verify Firebase ID token from phone OTP and issue our JWT
router.post('/firebase-login', async (req, res) => {
  try {
    const { idToken, role, name } = req.body;
    if (!idToken) return res.status(400).json({ message: 'Firebase ID token required' });

    // Verify the token with Firebase Admin
    const decoded = await verifyFirebaseToken(idToken);
    if (!decoded) return res.status(503).json({ message: 'Firebase not configured on server' });

    const phone = decoded.phone_number?.replace('+91', '').replace('+', '');
    if (!phone) return res.status(400).json({ message: 'No phone number in Firebase token' });

    // Find or create user
    let user = await User.findOne({ phone });
    if (!user) {
      // New user — create account with provided role/name
      user = await User.create({
        name: name || `User ${phone.slice(-4)}`,
        phone,
        password: Math.random().toString(36).slice(-10) + '!Aa1', // random secure password
        role: role || 'consumer',
        isActive: true,
      });
    }

    if (!user.isActive) return res.status(403).json({ message: 'Account is disabled' });

    const token = signToken(user._id);
    res.json({ ...user.toJSON(), token });
  } catch (err) {
    console.error('[FirebaseLogin]', err.message);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
