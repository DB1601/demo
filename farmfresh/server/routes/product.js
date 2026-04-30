const express = require('express');
const Product = require('../models/Product');
const { protect, authorize } = require('../middleware/auth');
const { haversineDistance } = require('../utils/geo');

const router = express.Router();

// GET /api/product — Browse with two-pass geo fallback
router.get('/', protect, async (req, res) => {
  try {
    const { lat, lng, radius = 5, category, search, organic, sort, orderType } = req.query;

    const baseQuery = { isAvailable: true, quantity: { $gt: 0 } };
    if (category && category !== 'all') baseQuery.category = category;
    if (organic === 'true') baseQuery.isOrganic = true;
    if (orderType) baseQuery.orderType = { $in: [orderType, 'both'] };
    if (search) baseQuery.cropName = { $regex: search, $options: 'i' };

    let sortObj = { createdAt: -1 };
    if (sort === 'price_low') sortObj = { pricePerKg: 1 };
    else if (sort === 'price_high') sortObj = { pricePerKg: -1 };
    else if (sort === 'freshest') sortObj = { harvestDate: -1 };
    else if (sort === 'popular') sortObj = { soldQuantity: -1 };

    const withDistance = (items, uLat, uLng) =>
      items.map((p) => {
        const obj = p.toObject ? p.toObject() : { ...p };
        const c = p.location && p.location.coordinates;
        if (c && c.length === 2) {
          obj.distanceKm = parseFloat(haversineDistance(uLat, uLng, c[1], c[0]).toFixed(1));
        }
        return obj;
      });

    const uLat = lat ? parseFloat(lat) : null;
    const uLng = lng ? parseFloat(lng) : null;

    // Pass 1: geo-restricted within radius (if coordinates provided)
    if (uLat && uLng) {
      try {
        const geoQ = {
          ...baseQuery,
          'location.coordinates': {
            $nearSphere: {
              $geometry: { type: 'Point', coordinates: [uLng, uLat] },
              $maxDistance: parseFloat(radius) * 1000,
            },
          },
        };
        const geo = await Product.find(geoQ)
          .populate('farmer', 'name phone avatar rating location farmDetails isVerified')
          .limit(100);
        if (geo.length > 0) return res.json(withDistance(geo, uLat, uLng));
      } catch (e) {
        console.warn('[Product] geo error, fallback:', e.message);
      }
    }

    // Pass 2: fallback — all matching product (demo mode)
    const all = await Product.find(baseQuery)
      .populate('farmer', 'name phone avatar rating location farmDetails isVerified')
      .sort(sortObj)
      .limit(100);
    const result = uLat && uLng ? withDistance(all, uLat, uLng) : all.map(p => p.toObject());
    res.json(result);
  } catch (err) {
    console.error('[Product]', err.message);
    res.status(500).json({ message: err.message });
  }
});

// GET /api/product/farmer/my — Farmer's own listings
router.get('/farmer/my', protect, authorize('farmer', 'helper', 'admin'), async (req, res) => {
  try {
    const farmerId = req.query.farmerId || req.user._id;
    const product = await Product.find({ farmer: farmerId }).sort({ createdAt: -1 });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/product/farmer/stats
router.get('/farmer/stats', protect, authorize('farmer'), async (req, res) => {
  try {
    const all = await Product.find({ farmer: req.user._id });
    const items = all.map((p) => ({
      _id: p._id,
      cropName: p.cropName,
      category: p.category,
      pricePerKg: p.pricePerKg,
      quantity: p.quantity,
      soldQuantity: p.soldQuantity,
      revenue: p.soldQuantity * p.pricePerKg,
      image: p.image,
      isAvailable: p.isAvailable,
    }));
    const totalRevenue = items.reduce((s, p) => s + p.revenue, 0);
    const totalSold = items.reduce((s, p) => s + p.soldQuantity, 0);
    res.json({ items, totalRevenue, totalSold });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/product/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('farmer', 'name phone avatar rating location farmDetails isVerified');
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/product
router.post('/', protect, authorize('farmer', 'helper', 'admin'), async (req, res) => {
  try {
    const farmer = req.body.farmer || req.user._id;
    const product = await Product.create({
      ...req.body,
      farmer,
      location: req.body.location || req.user.location,
    });
    await product.populate('farmer', 'name phone avatar rating location');
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/product/:id
router.put('/:id', protect, authorize('farmer', 'helper', 'admin'), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (req.user.role === 'farmer' && product.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not your listing' });
    }
    Object.assign(product, req.body);
    await product.save();
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/product/:id
router.delete('/:id', protect, authorize('farmer', 'admin'), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (req.user.role === 'farmer' && product.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not your listing' });
    }
    await product.deleteOne();
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
