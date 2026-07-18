const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true },
  },
  { timestamps: true } // adds createdAt + updatedAt automatically
);

// "Newest first" feed, no category filter: sort by createdAt desc,
// tie-broken by _id desc (in case two products share the exact same ms timestamp)
ProductSchema.index({ createdAt: -1, _id: -1 });

// Same feed, filtered by category. Without this compound index, filtering
// by category on 200k docs would force a full collection scan even though
// the index above exists — a query filtering on `category` can't use an
// index that doesn't lead with `category`.
ProductSchema.index({ category: 1, createdAt: -1, _id: -1 });

module.exports = mongoose.model('Product', ProductSchema);