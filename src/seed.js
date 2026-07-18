require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./db');

const CATEGORIES = [
  'Electronics', 'Home & Kitchen', 'Clothing', 'Sports & Outdoors',
  'Toys & Games', 'Books', 'Beauty', 'Automotive', 'Grocery', 'Office Supplies',
];

const ADJECTIVES = [
  'Premium', 'Compact', 'Wireless', 'Portable', 'Eco-Friendly',
  'Smart', 'Classic', 'Deluxe', 'Advanced', 'Essential',
];

const NOUNS = [
  'Blender', 'Backpack', 'Headphones', 'Lamp', 'Chair', 'Monitor',
  'Bottle', 'Jacket', 'Speaker', 'Camera', 'Notebook', 'Charger',
  'Watch', 'Mug', 'Desk',
];

function randomFrom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

const TOTAL = 200000;
const BATCH_SIZE = 2000;

async function seed() {
  await connectDB();
  const collection = mongoose.connection.db.collection('products');

  console.log('Clearing existing products...');
  await collection.deleteMany({});

  console.log(`Seeding ${TOTAL} products in batches of ${BATCH_SIZE}...`);

  const now = Date.now();
  const oneYearMs = 1000 * 60 * 60 * 24 * 365;

  let inserted = 0;
  for (let i = 0; i < TOTAL; i += BATCH_SIZE) {
    const size = Math.min(BATCH_SIZE, TOTAL - i);
    const batch = [];

    for (let j = 0; j < size; j++) {
      const createdAt = new Date(now - Math.random() * oneYearMs);
      batch.push({
        name: `${randomFrom(ADJECTIVES)} ${randomFrom(NOUNS)}`,
        category: randomFrom(CATEGORIES),
        price: Math.round((Math.random() * 490 + 10) * 100) / 100,
        createdAt,
        updatedAt: createdAt,
      });
    }

    await collection.insertMany(batch, { ordered: false });
    inserted += batch.length;
    process.stdout.write(`\rInserted ${inserted}/${TOTAL}`);
  }

  console.log('\nCreating indexes...');
  await collection.createIndex({ createdAt: -1, _id: -1 });
  await collection.createIndex({ category: 1, createdAt: -1, _id: -1 });

  console.log('Done.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
