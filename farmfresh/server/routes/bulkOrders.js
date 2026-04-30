const express = require('express');
const BulkOrder = require('../models/BulkOrder');
const Product = require('../models/Product');
const { protect, authorize } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/bulk-orders — All active bulk orders
router.get('/', protect, async (req, res) => {
  try {
    const orders = await BulkOrder.find({ status: { $in: ['active', 'unlocked'] } })
      .populate('creator', 'name avatar')
      .populate('product', 'cropName image category isOrganic location farmer')
      .populate('participants.user', 'name avatar')
      .sort({ deadline: 1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/bulk-orders/my — MUST be before /:id
router.get('/my', protect, authorize('consumer'), async (req, res) => {
  try {
    const orders = await BulkOrder.find({ 'participants.user': req.user._id })
      .populate('product', 'cropName image category')
      .populate('participants.user', 'name avatar')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/bulk-orders — Create bulk order
router.post('/', protect, authorize('consumer'), async (req, res) => {
  try {
    const { productId, targetQuantity, deadline, deliveryAddress, description } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (!['community', 'both'].includes(product.orderType)) {
      return res.status(400).json({ message: 'This product does not support community orders' });
    }
    const bulkOrder = await BulkOrder.create({
      creator: req.user._id,
      product: productId,
      cropName: product.cropName,
      targetQuantity,
      originalPrice: product.pricePerKg,
      bulkPrice: product.communityPrice || Math.round(product.pricePerKg * 0.85),
      savings: product.pricePerKg - (product.communityPrice || Math.round(product.pricePerKg * 0.85)),
      deadline: new Date(deadline),
      deliveryAddress,
      description: description || product.description,
      image: product.image,
    });
    res.status(201).json(bulkOrder);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/bulk-orders/seed — Create test orders from community-enabled product
router.post('/seed', protect, authorize('admin', 'consumer'), async (req, res) => {
  try {
    // Find product with community ordering enabled
    const communityProduct = await Product.find({
      orderType: { $in: ['community', 'both'] },
      isAvailable: true,
    }).limit(5);

    if (communityProduct.length === 0) {
      return res.status(400).json({ message: 'No community-enabled product found. Add product with Community order type first.' });
    }

    const deadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    const created = [];

    for (const product of communityProduct) {
      const existing = await BulkOrder.findOne({
        product: product._id,
        status: { $in: ['active', 'unlocked'] },
      });
      if (existing) continue; // skip if already has an active order

      const bulkPrice = product.communityPrice || Math.round(product.pricePerKg * 0.85);
      const order = await BulkOrder.create({
        creator: req.user._id,
        product: product._id,
        cropName: product.cropName,
        targetQuantity: product.communityTargetQty || 50,
        originalPrice: product.pricePerKg,
        bulkPrice,
        savings: product.pricePerKg - bulkPrice,
        deadline,
        description: product.description || `Community bulk order for fresh ${product.cropName}`,
        image: product.image,
      });
      created.push(order);
    }

    res.json({ message: `Created ${created.length} community orders`, orders: created });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/bulk-orders/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await BulkOrder.findById(req.params.id)
      .populate('creator', 'name avatar')
      .populate('product', 'cropName image category farmer')
      .populate('participants.user', 'name avatar');
    if (!order) return res.status(404).json({ message: 'Bulk order not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/bulk-orders/:id/join
router.post('/:id/join', protect, authorize('consumer'), async (req, res) => {
  try {
    const { quantity } = req.body;
    const bulkOrder = await BulkOrder.findById(req.params.id);
    if (!bulkOrder) return res.status(404).json({ message: 'Not found' });
    if (bulkOrder.status !== 'active') return res.status(400).json({ message: 'Group order is no longer active' });
    if (bulkOrder.deadline < new Date()) return res.status(400).json({ message: 'Deadline passed' });

    const alreadyJoined = bulkOrder.participants.find((p) => p.user.toString() === req.user._id.toString());
    if (alreadyJoined) return res.status(400).json({ message: 'Already joined' });

    const remaining = bulkOrder.targetQuantity - bulkOrder.currentQuantity;
    if (quantity > remaining) return res.status(400).json({ message: `Only ${remaining} kg remaining` });

    bulkOrder.participants.push({
      user: req.user._id, name: req.user.name,
      quantity, amountDue: quantity * bulkOrder.bulkPrice,
    });
    bulkOrder.currentQuantity += quantity;
    if (bulkOrder.currentQuantity >= bulkOrder.targetQuantity) bulkOrder.status = 'unlocked';
    await bulkOrder.save();

    const io = req.app.get('io');
    io && io.to(`bulk_${bulkOrder._id}`).emit('bulk:update', bulkOrder);

    if (bulkOrder.status === 'unlocked') {
      for (const p of bulkOrder.participants) {
        await createNotification(io, {
          userId: p.user, type: 'bulk_order', icon: '🎉',
          title: 'Group Order Unlocked!',
          message: `Your group order for ${bulkOrder.cropName} has reached its target! Pay now.`,
          link: `/community`,
        });
      }
    }

    res.json(bulkOrder);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/bulk-orders/:id/pay
router.post('/:id/pay', protect, authorize('consumer'), async (req, res) => {
  try {
    const { paymentMethod = 'upi', upiId, deliveryAddress } = req.body;
    const bulkOrder = await BulkOrder.findById(req.params.id)
      .populate('product', 'cropName image category farmer pricePerKg unit');
    if (!bulkOrder) return res.status(404).json({ message: 'Order not found' });

    if (!['unlocked', 'active'].includes(bulkOrder.status)) {
      return res.status(400).json({ message: 'This order is not ready for payment' });
    }

    const participant = bulkOrder.participants.find(
      (p) => p.user.toString() === req.user._id.toString()
    );
    if (!participant) return res.status(403).json({ message: 'You have not joined this order' });
    if (participant.paid) return res.status(400).json({ message: 'Already paid' });

    const Order = require('../models/Order');
    const orderCount = await Order.countDocuments();
    const order = await Order.create({
      consumer: req.user._id,
      farmer: bulkOrder.product?.farmer,
      orderNumber: `BO${Date.now()}${orderCount}`,
      items: [{
        product: bulkOrder.product?._id,
        cropName: bulkOrder.cropName,
        image: bulkOrder.image,
        quantity: participant.quantity,
        unit: bulkOrder.product?.unit || 'kg',
        pricePerKg: bulkOrder.bulkPrice,
        subtotal: participant.amountDue,
      }],
      deliveryAddress: deliveryAddress || bulkOrder.deliveryAddress,
      subtotal: participant.amountDue,
      deliveryFee: 0,
      finalAmount: participant.amountDue,
      paymentMethod,
      paymentStatus: 'paid',
      status: 'confirmed',
    });

    participant.paid = true;
    participant.paidAt = new Date();
    participant.orderId = order._id;
    await bulkOrder.save();

    const io = req.app.get('io');
    if (bulkOrder.product?.farmer) {
      await createNotification(io, {
        userId: bulkOrder.product.farmer,
        type: 'new_order', icon: '📦',
        title: 'Community Order Payment Received',
        message: `${req.user.name} paid ₹${participant.amountDue} for ${participant.quantity}kg of ${bulkOrder.cropName}`,
        link: `/farmer/orders`,
      });
    }

    res.status(201).json({ message: 'Payment successful!', order });
  } catch (err) {
    console.error('[BulkPay]', err.message);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
