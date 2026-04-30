const express = require('express');
const User = require('../models/User');
const Order = require('../models/Order');
const Product = require('../models/Product');
const BulkOrder = require('../models/BulkOrder');
const PricingSettings = require('../models/PricingSettings');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/admin/stats
router.get('/stats', protect, authorize('admin'), async (req, res) => {
  try {
    const { timeframe = 'year' } = req.query;
    const [totalUsers, totalFarmers, totalConsumers, totalDrivers, totalHelpers,
      totalOrders, deliveredOrders, pendingOrders, totalProduct, activeBulkOrders] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'farmer' }),
      User.countDocuments({ role: 'consumer' }),
      User.countDocuments({ role: 'driver' }),
      User.countDocuments({ role: 'helper' }),
      Order.countDocuments(),
      Order.countDocuments({ status: 'delivered' }),
      Order.countDocuments({ status: 'pending' }),
      Product.countDocuments({ isAvailable: true }),
      BulkOrder.countDocuments({ status: { $in: ['active', 'unlocked'] } }),
    ]);

    const revenueResult = await Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$finalAmount' } } },
    ]);
    const totalRevenue = revenueResult[0]?.total || 0;
    const deliveryRate = totalOrders > 0 ? Math.round((deliveredOrders / totalOrders) * 100) : 0;

    // Time-based chart data
    const now = new Date();
    let matchStage = { paymentStatus: 'paid' };
    let groupStage, sortStage;

    if (timeframe === 'day') {
      matchStage.createdAt = { $gte: new Date(now - 24 * 3600000) };
      groupStage = { _id: { hour: { $hour: '$createdAt' } }, count: { $sum: 1 }, revenue: { $sum: '$finalAmount' } };
      sortStage = { '_id.hour': 1 };
    } else if (timeframe === 'week') {
      matchStage.createdAt = { $gte: new Date(now - 7 * 86400000) };
      groupStage = { _id: { day: { $dayOfWeek: '$createdAt' } }, count: { $sum: 1 }, revenue: { $sum: '$finalAmount' } };
      sortStage = { '_id.day': 1 };
    } else if (timeframe === 'month') {
      matchStage.createdAt = { $gte: new Date(now - 30 * 86400000) };
      groupStage = { _id: { day: { $dayOfMonth: '$createdAt' } }, count: { $sum: 1 }, revenue: { $sum: '$finalAmount' } };
      sortStage = { '_id.day': 1 };
    } else {
      matchStage.createdAt = { $gte: new Date(now.getFullYear(), 0, 1) };
      groupStage = { _id: { month: { $month: '$createdAt' } }, count: { $sum: 1 }, revenue: { $sum: '$finalAmount' } };
      sortStage = { '_id.month': 1 };
    }

    const aggregated = await Order.aggregate([{ $match: matchStage }, { $group: groupStage }, { $sort: sortStage }]);
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

    const chartData = aggregated.map((item) => {
      let name = '';
      if (timeframe === 'day') name = `${item._id.hour}:00`;
      else if (timeframe === 'week') name = days[(item._id.day - 1) % 7];
      else if (timeframe === 'month') name = `Day ${item._id.day}`;
      else name = months[(item._id.month || 1) - 1];
      return { name, orders: item.count, sales: item.revenue, profit: Math.round(item.revenue * 0.05) };
    });

    const recentOrders = await Order.find()
      .populate('consumer', 'name')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      totalUsers, totalFarmers, totalConsumers, totalDrivers, totalHelpers,
      totalOrders, deliveredOrders, pendingOrders, totalProduct, activeBulkOrders,
      totalRevenue, deliveryRate, chartData, recentOrders,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/users — admin sees all, helpers can only see farmers
router.get('/users', protect, authorize('admin', 'helper'), async (req, res) => {
  try {
    const { role } = req.query;
    // Helpers can only view farmers in their area
    let query = role && role !== 'all' ? { role } : {};
    if (req.user.role === 'helper') {
      // Helpers can only browse farmers
      query = { role: 'farmer', ...( role === 'farmer' ? {} : {}) };
    }
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// PUT /api/admin/users/:id/toggle-active
router.put('/users/:id/toggle-active', protect, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.isActive = !user.isActive;
    await user.save();
    res.json({ message: `User ${user.isActive ? 'activated' : 'deactivated'}`, user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/admin/farmers/:id/verify — Helper or Admin verifies a farmer
router.put('/farmers/:id/verify', protect, authorize('admin', 'helper'), async (req, res) => {
  try {
    const farmer = await User.findOne({ _id: req.params.id, role: 'farmer' });
    if (!farmer) return res.status(404).json({ message: 'Farmer not found' });
    farmer.isVerified = !farmer.isVerified;
    farmer.verifiedAt = farmer.isVerified ? new Date() : null;
    farmer.verifiedBy = farmer.isVerified ? req.user._id : null;
    await farmer.save();
    res.json({
      message: farmer.isVerified ? `${farmer.name} is now verified ✓` : `Verification removed for ${farmer.name}`,
      farmer: { _id: farmer._id, name: farmer.name, isVerified: farmer.isVerified },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/orders
router.get('/orders', protect, authorize('admin'), async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('consumer', 'name phone')
      .populate('driver', 'name phone')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/settings
router.get('/settings', protect, authorize('admin'), async (req, res) => {
  try {
    let settings = await PricingSettings.findOne().sort({ updatedAt: -1 });
    if (!settings) settings = await PricingSettings.create({});
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/admin/settings
router.put('/settings', protect, authorize('admin'), async (req, res) => {
  try {
    let settings = await PricingSettings.findOne().sort({ updatedAt: -1 });
    if (!settings) {
      settings = await PricingSettings.create({ ...req.body, updatedBy: req.user._id });
    } else {
      Object.assign(settings, req.body);
      settings.updatedBy = req.user._id;
      await settings.save();
    }
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/admin/helpers/:id/approve
router.put('/helpers/:id/approve', protect, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findOneAndUpdate({ _id: req.params.id, role: 'helper' }, { isApproved: true }, { new: true });
    if (!user) return res.status(404).json({ message: 'Helper not found' });
    res.json({ message: 'Helper approved', user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', protect, authorize('admin'), async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
