require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./db');
const Product = require('./models/Product');

const app = express();
app.use(cors());

app.use(express.static('public'));

app.get('/api/categories', async (req, res) => {
  try {
    const categories = await Product.distinct('category');
    res.json(categories);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const { category, cursor } = req.query;

    const filter = {};
    if (category) filter.category = category;

    if (cursor) {
      const [createdAtStr, id] = Buffer.from(cursor, 'base64').toString('utf8').split('|');
      filter.$or = [
        { createdAt: { $lt: new Date(createdAtStr) } },
        { createdAt: new Date(createdAtStr), _id: { $lt: new mongoose.Types.ObjectId(id) } },
      ];
    }

    // Fetch one extra document so we know whether there's a next page,
    // without needing a separate count query.
    const docs = await Product.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1)
      .lean();

    const hasMore = docs.length > limit;
    const products = hasMore ? docs.slice(0, limit) : docs;

    let nextCursor = null;
    if (hasMore) {
      const last = products[products.length - 1];
      nextCursor = Buffer.from(`${last.createdAt.toISOString()}|${last._id}`).toString('base64');
    }

    res.json({ products, nextCursor, hasMore });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});
const { faker } = require('@faker-js/faker');

app.use(express.json());

app.post('/api/simulate-changes', async (req, res) => {
  try {
    const insertCount = 50;
    const updateCount = 50;
    const now = new Date();

    const newDocs = Array.from({ length: insertCount }, () => ({
      name: `${faker.commerce.productAdjective()} ${faker.commerce.product()}`,
      category: faker.helpers.arrayElement([
        'Electronics', 'Home & Kitchen', 'Clothing', 'Sports & Outdoors',
        'Toys & Games', 'Books', 'Beauty', 'Automotive', 'Grocery', 'Office Supplies',
      ]),
      price: Math.round((Math.random() * 490 + 10) * 100) / 100,
      createdAt: now,
      updatedAt: now,
    }));
    await mongoose.connection.db.collection('products').insertMany(newDocs, { ordered: false });

    // Also bump updatedAt on some random EXISTING products, to prove
    // edits don't move products around in the "newest first" feed.
    const sample = await mongoose.connection.db.collection('products')
      .aggregate([{ $sample: { size: updateCount } }]).toArray();
    const ids = sample.map((d) => d._id);
    await mongoose.connection.db.collection('products')
      .updateMany({ _id: { $in: ids } }, { $set: { updatedAt: new Date() } });

    res.json({ inserted: insertCount, updatedExisting: ids.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});
const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });