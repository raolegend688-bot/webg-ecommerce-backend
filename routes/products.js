const express = require("express");
const router = express.Router();
const Product = require("../models/Product");
const Store = require("../models/Store");
const { protect } = require("../middleware/auth");

// ── Helper: verify store ownership ───────────────────────────
const verifyStoreOwner = async (storeId, userId) => {
  const store = await Store.findById(storeId);
  if (!store) throw new Error("Store not found");
  if (store.ownerId.toString() !== userId.toString()) throw new Error("Not authorized");
  return store;
};

// GET /api/products?storeId=&category=&featured=&search=&page=&limit=
router.get("/", async (req, res) => {
  try {
    const { storeId, category, featured, search, page = 1, limit = 12 } = req.query;
    if (!storeId) return res.status(400).json({ message: "storeId is required" });

    const filter = { storeId, isActive: true };
    if (category && category !== "all") filter.category = category;
    if (featured === "true") filter.isFeatured = true;
    if (search) filter.name = { $regex: search, $options: "i" };

    const skip = (Number(page) - 1) * Number(limit);
    const [products, total] = await Promise.all([
      Product.find(filter).skip(skip).limit(Number(limit)).sort({ createdAt: -1 }),
      Product.countDocuments(filter),
    ]);

    res.json({ products, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/products/:id
router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product || !product.isActive) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/products  — add product (store owner only)
router.post("/", protect, async (req, res) => {
  try {
    await verifyStoreOwner(req.body.storeId, req.user._id);
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    res.status(err.message === "Not authorized" ? 403 : 500).json({ message: err.message });
  }
});

// PUT /api/products/:id
router.put("/:id", protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    await verifyStoreOwner(product.storeId, req.user._id);
    const updated = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/products/:id
router.delete("/:id", protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    await verifyStoreOwner(product.storeId, req.user._id);
    await product.deleteOne();
    res.json({ message: "Product deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
