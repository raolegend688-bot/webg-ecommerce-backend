const mongoose = require("mongoose");

const ProductSchema = new mongoose.Schema(
  {
    storeId: { type: mongoose.Schema.Types.ObjectId, ref: "Store", required: true },

    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    comparePrice: { type: Number, default: 0 }, // original price for "strike-through"
    category: { type: String, required: true },
    images: [{ type: String }], // URLs
    stock: { type: Number, default: 0 },
    sku: { type: String, default: "" },
    tags: [{ type: String }],
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },

    ratings: {
      average: { type: Number, default: 0 },
      count: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

ProductSchema.index({ storeId: 1, category: 1 });
ProductSchema.index({ storeId: 1, isFeatured: 1 });

module.exports = mongoose.model("Product", ProductSchema);
