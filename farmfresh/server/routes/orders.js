const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { protect, authorize } = require('../middleware/auth');
const { calculateDeliveryFee } = require('../utils/pricing');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// POST /api/orders/calculate-fee — Dynamic fee preview
router.post('/calculate-fee', protect, async (req, res) => {
  try {
    const { fromCoords, toCoords, orderAmount } = req.body;
    if (!fromCoords || !toCoords) return res.status(400).json({ message: 'Coordinates required' });
    const result = await calculateDeliveryFee(fromCoords, toCoords, orderAmount || 0);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/orders/create-payment-intent
router.post('/create-payment-intent', protect, authorize('consumer'), async (req, res) => {
  try {
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    const { amount } = req.body;
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'inr',
      automatic_payment_methods: { enabled: true },
    });
    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/orders — Place order
router.post('/', protect, authorize('consumer', 'helper'), async (req, res) => {
  try {
    const { items, deliveryAddress, paymentMethod, notes, fromCoords } = req.body;
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.productId).populate('farmer');
      if (!product || !product.isAvailable) {
        return res.status(400).json({ message: `${item.cropName || 'Item'} is no longer available` });
      }
      if (product.quantity < item.quantity) {
        return res.status(400).json({ message: `Insufficient stock for ${product.cropName}` });
      }
      const subtotal = product.pricePerKg * item.quantity;
      totalAmount += subtotal;
      orderItems.push({
        product: product._id,
        farmer: product.farmer._id,
        cropName: product.cropName,
        quantity: item.quantity,
        unit: product.unit || 'kg',
        pricePerKg: product.pricePerKg,
        subtotal,
        image: product.image,
      });
      product.quantity -= item.quantity;
      product.soldQuantity = (product.soldQuantity || 0) + item.quantity;
      if (product.quantity <= 0) product.isAvailable = false;
      await product.save();
    }

    // Dynamic delivery fee
    let deliveryFee = 30;
    let deliveryFeeBreakdown = { baseFee: 20, distanceFee: 10, surgeFee: 0, distanceKm: 2 };
    if (fromCoords && deliveryAddress?.coordinates?.length === 2) {
      const result = await calculateDeliveryFee(fromCoords, deliveryAddress.coordinates, totalAmount);
      deliveryFee = result.fee;
      deliveryFeeBreakdown = result.breakdown;
    }

    const io = req.app.get('io');

    const order = await Order.create({
      consumer: req.user._id,
      items: orderItems,
      totalAmount,
      deliveryFee,
      deliveryFeeBreakdown,
      finalAmount: totalAmount + deliveryFee,
      deliveryAddress,
      paymentMethod: paymentMethod || 'cod',
      paymentStatus: paymentMethod === 'online' ? 'paid' : 'pending',
      notes: notes || '',
      placedByHelper: req.user.role === 'helper' ? req.user._id : null,
      estimatedDelivery: new Date(Date.now() + 2 * 60 * 60 * 1000),
      statusHistory: [{ status: 'pending', timestamp: new Date(), note: 'Order placed' }],
    });

    const populated = await Order.findById(order._id)
      .populate('consumer', 'name phone location')
      .populate('items.farmer', 'name phone location');

    // Notify farmers
    const farmerIds = [...new Set(orderItems.map((i) => i.farmer.toString()))];
    for (const fid of farmerIds) {
      io && io.to(`farmer_${fid}`).emit('order:new', populated);
      await createNotification(io, {
        userId: fid, type: 'order_new', icon: '📦',
        title: 'New Order!',
        message: `You have a new order #${order.orderNumber} for ₹${totalAmount}`,
        link: '/farmer/orders', data: { orderId: order._id },
      });
    }

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/orders/available/drivers
router.get('/available/drivers', protect, authorize('driver'), async (req, res) => {
  try {
    const orders = await Order.find({ status: 'ready', driver: null })
      .populate('consumer', 'name phone location')
      .populate('items.farmer', 'name phone location')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/orders/my
router.get('/my', protect, async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'consumer') query.consumer = req.user._id;
    else if (req.user.role === 'farmer') query['items.farmer'] = req.user._id;
    else if (req.user.role === 'driver') query.driver = req.user._id;

    const orders = await Order.find(query)
      .populate('consumer', 'name phone location')
      .populate('items.farmer', 'name phone location farmDetails')
      .populate('driver', 'name phone vehicleDetails')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/orders/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('consumer', 'name phone location')
      .populate('items.farmer', 'name phone location farmDetails')
      .populate('driver', 'name phone vehicleDetails location');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/orders/:id/status
router.put('/:id/status', protect, async (req, res) => {
  try {
    const { status, note } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    order.status = status;
    order.statusHistory.push({ status, timestamp: new Date(), note: note || '', updatedBy: req.user._id });
    if (status === 'delivered') { order.deliveredAt = new Date(); order.paymentStatus = 'paid'; }
    if (status === 'cancelled') {
      order.cancelledAt = new Date();
      order.cancelReason = note || '';
      for (const item of order.items) {
        const product = await Product.findById(item.product);
        if (product) {
          product.quantity += item.quantity;
          product.soldQuantity = Math.max(0, (product.soldQuantity || 0) - item.quantity);
          product.isAvailable = product.quantity > 0;
          await product.save();
        }
      }
    }
    await order.save();

    const populated = await Order.findById(order._id)
      .populate('consumer', 'name phone')
      .populate('items.farmer', 'name phone')
      .populate('driver', 'name phone');

    const io = req.app.get('io');
    if (io) {
      io.to(`consumer_${order.consumer}`).emit('order:status', populated);
      io.to(`order_${order._id}`).emit('order:status', populated);
    }

    // Notify consumer
    await createNotification(io, {
      userId: order.consumer, type: 'order_status', icon: '🚚',
      title: `Order ${status.replace('_', ' ')}`,
      message: `Your order #${order.orderNumber} is now ${status.replace('_', ' ')}`,
      link: `/orders/${order._id}/track`, data: { orderId: order._id },
    });

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/orders/:id/accept-delivery
router.put('/:id/accept-delivery', protect, authorize('driver'), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.driver) return res.status(400).json({ message: 'Already assigned' });

    order.driver = req.user._id;
    order.status = 'picked';
    order.statusHistory.push({ status: 'picked', timestamp: new Date(), note: `Driver ${req.user.name} picked up` });
    await order.save();

    const populated = await Order.findById(order._id)
      .populate('consumer', 'name phone location')
      .populate('items.farmer', 'name phone location')
      .populate('driver', 'name phone vehicleDetails');

    const io = req.app.get('io');
    io && io.to(`consumer_${order.consumer}`).emit('order:status', populated);

    await createNotification(io, {
      userId: order.consumer, type: 'delivery_update', icon: '🏍️',
      title: 'Driver on the way!',
      message: `${req.user.name} has picked up your order #${order.orderNumber}`,
      link: `/orders/${order._id}/track`, data: { orderId: order._id },
    });

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/orders/:id/rate
router.put('/:id/rate', protect, authorize('consumer'), async (req, res) => {
  try {
    const { rating, review } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { rating, review },
      { new: true }
    );
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
