require('dotenv').config();
const mongoose = require('mongoose');

async function migrate() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/farmfresh');
  const db = mongoose.connection.db;

  try {
    console.log('1. Renaming produces collection to products...');
    const collections = await db.listCollections().toArray();
    const hasProduces = collections.find(c => c.name === 'produces');
    const hasProducts = collections.find(c => c.name === 'products');
    
    if (hasProduces && !hasProducts) {
      await db.collection('produces').rename('products');
      console.log('✅ Renamed produces to products');
    } else {
      console.log('⏭️  Skipped collection rename (produces not found or products already exists)');
    }

    console.log('2. Updating BulkOrders collection...');
    const bulkResult = await db.collection('bulkorders').updateMany(
      { produce: { $exists: true } },
      { $rename: { 'produce': 'product' } }
    );
    console.log(`✅ Updated ${bulkResult.modifiedCount} bulk orders`);

    console.log('3. Updating Orders collection (items.produce to items.product)...');
    // First find orders that have items with 'produce'
    const orders = await db.collection('orders').find({ 'items.produce': { $exists: true } }).toArray();
    let updatedOrdersCount = 0;
    
    for (const order of orders) {
      const updatedItems = order.items.map(item => {
        if (item.produce) {
          item.product = item.produce;
          delete item.produce;
        }
        return item;
      });
      
      await db.collection('orders').updateOne(
        { _id: order._id },
        { $set: { items: updatedItems } }
      );
      updatedOrdersCount++;
    }
    console.log(`✅ Updated ${updatedOrdersCount} orders`);

    console.log('Migration complete!');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    mongoose.disconnect();
  }
}

migrate();
