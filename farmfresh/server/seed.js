require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Product = require('./models/Product');
const Order = require('./models/Order');
const BulkOrder = require('./models/BulkOrder');
const PricingSettings = require('./models/PricingSettings');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    await User.deleteMany({});
    await Product.deleteMany({});
    await Order.deleteMany({});
    await BulkOrder.deleteMany({});
    await PricingSettings.deleteMany({});
    console.log('Cleared existing data');

    // Default pricing settings
    await PricingSettings.create({
      baseFee: 20, perKmRate: 8, surgeMultiplier: 1.0,
      freeDeliveryThreshold: 500, maxRadius: 5, platformCommission: 5, driverMinPayout: 15,
      peakHours: { enabled: true, start: 8, end: 10, multiplier: 1.2 },
      eveningPeak: { enabled: true, start: 17, end: 20, multiplier: 1.15 },
    });
    console.log('Created pricing settings');

    // Farmers - All near Bengaluru for demo (within 5km of each other)
    const farmers = await User.create([
      {
        name: 'Rajesh Kumar', phone: '9876543210', password: 'farmer123', role: 'farmer',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        rating: 4.8, totalEarnings: 45000, isVerified: true,
        location: { type: 'Point', coordinates: [77.5946, 12.9716], address: 'Hesaraghatta Road', city: 'Bengaluru', pincode: '560057' },
        farmDetails: { farmName: 'Kumar Organic Farm', farmSize: '5 acres', crops: ['Tomatoes', 'Onions', 'Potatoes'], description: 'Organic farming since 2018.' }
      },
      {
        name: 'Priya Devi', phone: '9876543211', password: 'farmer123', role: 'farmer',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
        rating: 4.9, totalEarnings: 62000, isVerified: true,
        location: { type: 'Point', coordinates: [77.6015, 12.9750], address: 'Yelahanka', city: 'Bengaluru', pincode: '560064' },
        farmDetails: { farmName: 'Devi Natural Farms', farmSize: '8 acres', crops: ['Mangoes', 'Grapes', 'Pomegranates'], description: 'Third-generation farmer. Premium fruits.' }
      },
      {
        name: 'Suresh Patel', phone: '9876543212', password: 'farmer123', role: 'farmer',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
        rating: 4.6, totalEarnings: 38000, isVerified: true,
        location: { type: 'Point', coordinates: [77.6080, 12.9680], address: 'Vidyaranyapura', city: 'Bengaluru', pincode: '560097' },
        farmDetails: { farmName: 'Patel Green Fields', farmSize: '12 acres', crops: ['Rice', 'Wheat', 'Turmeric'], description: 'Large-scale farming. Fair prices.' }
      },
      {
        name: 'Lakshmi Naidu', phone: '9876543213', password: 'farmer123', role: 'farmer',
        avatar: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=150',
        rating: 4.7, totalEarnings: 29000, isVerified: true,
        location: { type: 'Point', coordinates: [77.5880, 12.9760], address: 'Jalahalli', city: 'Bengaluru', pincode: '560013' },
        farmDetails: { farmName: 'Naidu Spice Garden', farmSize: '3 acres', crops: ['Chillies', 'Coriander', 'Curry Leaves'], description: 'Specialty herb and spice farm.' }
      },
    ]);

    const consumers = await User.create([
      {
        name: 'Anita Sharma', phone: '9988776655', password: 'consumer123', role: 'consumer',
        avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150',
        location: { type: 'Point', coordinates: [77.5950, 12.9720], address: '14, MG Road', city: 'Bengaluru', pincode: '560001' }
      },
      {
        name: 'Vikram Mehta', phone: '9988776656', password: 'consumer123', role: 'consumer',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        location: { type: 'Point', coordinates: [77.5990, 12.9740], address: '22, Indiranagar', city: 'Bengaluru', pincode: '560038' }
      },
      {
        name: 'Deepa Iyer', phone: '9988776657', password: 'consumer123', role: 'consumer',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        location: { type: 'Point', coordinates: [77.6020, 12.9700], address: '7, Koramangala', city: 'Bengaluru', pincode: '560034' }
      },
    ]);

    const drivers = await User.create([
      {
        name: 'Ravi Kumar', phone: '9111222333', password: 'driver123', role: 'driver',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
        rating: 4.6, totalEarnings: 18000,
        location: { type: 'Point', coordinates: [77.5960, 12.9725], address: 'Shivajinagar', city: 'Bengaluru', pincode: '560001' },
        vehicleDetails: { vehicleType: 'Bike', vehicleNumber: 'KA-01-AB-1234', isAvailable: true }
      },
      {
        name: 'Sanjay Yadav', phone: '9111222334', password: 'driver123', role: 'driver',
        avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
        rating: 4.4, totalEarnings: 12000,
        location: { type: 'Point', coordinates: [77.6000, 12.9730], address: 'Yeshwanthpur', city: 'Bengaluru', pincode: '560022' },
        vehicleDetails: { vehicleType: 'Mini Truck', vehicleNumber: 'KA-02-CD-5678', isAvailable: true }
      },
    ]);

    await User.create({
      name: 'Admin', phone: '9000000000', password: 'admin123', role: 'admin',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
      location: { type: 'Point', coordinates: [77.5970, 12.9715], address: 'FarmFresh HQ', city: 'Bengaluru', pincode: '560001' }
    });

    await User.create({
      name: 'Mohan Verma', phone: '9777000001', password: 'helper123', role: 'helper',
      isApproved: true,
      avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150',
      location: { type: 'Point', coordinates: [77.5940, 12.9710], address: 'Grameen Seva Kendra', city: 'Bengaluru', pincode: '560057' },
      helperDetails: { serviceArea: 'Bengaluru North', organisation: 'Grameen Seva NGO', experience: '3 years', bio: 'Helping farmers go digital.' }
    });

    console.log('Created all users');

    const productData = [
      { farmer: farmers[0]._id, cropName: 'Fresh Tomatoes', category: 'vegetables', description: 'Vine-ripened organic tomatoes. Perfect for salads and cooking.', pricePerKg: 35, quantity: 200, isOrganic: true, image: 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=600', location: farmers[0].location, minOrder: 1, orderType: 'both', communityPrice: 28, communityTarget: 50 },
      { farmer: farmers[0]._id, cropName: 'Red Onions', category: 'vegetables', description: 'Premium quality red onions. Stored in cool dry conditions.', pricePerKg: 25, quantity: 500, isOrganic: false, image: 'https://images.unsplash.com/photo-1508747703725-719777637510?w=600', location: farmers[0].location, minOrder: 1, orderType: 'normal' },
      { farmer: farmers[0]._id, cropName: 'Baby Potatoes', category: 'vegetables', description: 'Small, tender baby potatoes. Great for roasting.', pricePerKg: 30, quantity: 300, isOrganic: true, image: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=600', location: farmers[0].location, minOrder: 0.5, orderType: 'normal' },
      { farmer: farmers[1]._id, cropName: 'Alphonso Mangoes', category: 'fruits', description: 'Authentic Alphonso mangoes. Naturally ripened.', pricePerKg: 450, quantity: 100, isOrganic: true, image: 'https://images.unsplash.com/photo-1553279768-865429fa0078?w=600', location: farmers[1].location, minOrder: 1, orderType: 'both', communityPrice: 380, communityTarget: 20 },
      { farmer: farmers[1]._id, cropName: 'Thompson Grapes', category: 'fruits', description: 'Seedless green grapes, sweet and juicy. Export quality.', pricePerKg: 80, quantity: 150, isOrganic: false, image: 'https://images.unsplash.com/photo-1537640538966-79f369143f8f?w=600', location: farmers[1].location, minOrder: 0.5, orderType: 'normal' },
      { farmer: farmers[2]._id, cropName: 'Organic Turmeric', category: 'spices', description: 'Fresh ground turmeric. High curcumin content.', pricePerKg: 180, quantity: 50, isOrganic: true, image: 'https://images.unsplash.com/photo-1615485500834-bc10199bc727?w=600', location: farmers[2].location, minOrder: 0.25, orderType: 'normal' },
      { farmer: farmers[2]._id, cropName: 'Whole Wheat', category: 'grains', description: 'Stone-ground whole wheat. Rich in fiber.', pricePerKg: 40, quantity: 800, isOrganic: false, image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=600', location: farmers[2].location, minOrder: 5, orderType: 'both', communityPrice: 32, communityTarget: 100 },
      { farmer: farmers[3]._id, cropName: 'Green Chillies', category: 'spices', description: 'Fresh green chillies, medium heat.', pricePerKg: 60, quantity: 100, isOrganic: true, image: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=600', location: farmers[3].location, minOrder: 0.25, orderType: 'normal' },
      { farmer: farmers[3]._id, cropName: 'Curry Leaves', category: 'herbs', description: 'Aromatic curry leaves. Essential for cooking.', pricePerKg: 100, quantity: 20, isOrganic: true, image: 'https://images.unsplash.com/photo-1567306226416-28f0efdc88ce?w=600', location: farmers[3].location, minOrder: 0.1, orderType: 'normal' },
      { farmer: farmers[3]._id, cropName: 'Fresh Spinach', category: 'vegetables', description: 'Tender baby spinach leaves. Washed and ready.', pricePerKg: 45, quantity: 80, isOrganic: true, image: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=600', location: farmers[3].location, minOrder: 0.5, orderType: 'both', communityPrice: 36, communityTarget: 30 },
    ];

    const products = await Product.create(productData);
    console.log(`Created ${products.length} product items`);

    // Sample orders — insert one at a time to avoid duplicate orderNumber race
    await new Order({
      orderNumber: 'FF000001',
      consumer: consumers[0]._id,
      items: [{ product: products[0]._id, farmer: farmers[0]._id, cropName: 'Fresh Tomatoes', quantity: 5, pricePerKg: 35, subtotal: 175, image: products[0].image }],
      totalAmount: 175, deliveryFee: 20, deliveryFeeBreakdown: { baseFee: 20, distanceFee: 0, surgeFee: 0, distanceKm: 0.3 },
      finalAmount: 195, status: 'delivered', paymentStatus: 'paid', paymentMethod: 'online',
      deliveryAddress: { address: '14, MG Road', city: 'Bengaluru', pincode: '560001', coordinates: [77.5950, 12.9720] },
      driver: drivers[0]._id, deliveredAt: new Date('2026-04-27'),
      statusHistory: [
        { status: 'pending', timestamp: new Date('2026-04-26T10:00:00') },
        { status: 'confirmed', timestamp: new Date('2026-04-26T10:30:00') },
        { status: 'picked', timestamp: new Date('2026-04-27T08:00:00') },
        { status: 'delivered', timestamp: new Date('2026-04-27T10:00:00') },
      ],
    }).save();
    await new Order({
      orderNumber: 'FF000002',
      consumer: consumers[1]._id,
      items: [{ product: products[3]._id, farmer: farmers[1]._id, cropName: 'Alphonso Mangoes', quantity: 3, pricePerKg: 450, subtotal: 1350, image: products[3].image }],
      totalAmount: 1350, deliveryFee: 0, deliveryFeeBreakdown: { baseFee: 0, distanceFee: 0, surgeFee: 0, distanceKm: 0.8 },
      finalAmount: 1350, status: 'in_transit', paymentStatus: 'paid', paymentMethod: 'online',
      deliveryAddress: { address: '22, Indiranagar', city: 'Bengaluru', pincode: '560038', coordinates: [77.5990, 12.9740] },
      driver: drivers[1]._id,
      statusHistory: [
        { status: 'pending', timestamp: new Date('2026-04-29T08:00:00') },
        { status: 'confirmed', timestamp: new Date('2026-04-29T08:15:00') },
        { status: 'in_transit', timestamp: new Date('2026-04-29T09:30:00') },
      ],
    }).save();
    console.log('Created sample orders');

    // Bulk order
    await BulkOrder.create({
      creator: consumers[0]._id, product: products[0]._id, cropName: 'Fresh Tomatoes',
      targetQuantity: 50, currentQuantity: 19, originalPrice: 35, bulkPrice: 28, savings: 7,
      participants: [
        { user: consumers[0]._id, name: consumers[0].name, quantity: 8, amountDue: 224, paid: false },
        { user: consumers[1]._id, name: consumers[1].name, quantity: 6, amountDue: 168, paid: false },
        { user: consumers[2]._id, name: consumers[2].name, quantity: 5, amountDue: 140, paid: false },
      ],
      deadline: new Date(Date.now() + 2 * 86400000), status: 'active',
      deliveryAddress: { address: 'Common Pickup Point, MG Road', city: 'Bengaluru', pincode: '560001', coordinates: [77.5950, 12.9720] },
      image: products[0].image, description: 'Community bulk order for fresh tomatoes at discounted price!',
    });
    console.log('Created bulk order');

    console.log('\n✅ Seed completed!\n');
    console.log('📋 Login Credentials:');
    console.log('─────────────────────────────────');
    console.log('Farmers:   9876543210 – 9876543213 / farmer123');
    console.log('Consumers: 9988776655 – 9988776657 / consumer123');
    console.log('Drivers:   9111222333, 9111222334 / driver123');
    console.log('Admin:     9000000000 / admin123');
    console.log('Helper:    9777000001 / helper123');
    console.log('─────────────────────────────────\n');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seed();
