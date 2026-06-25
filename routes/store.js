const express = require("express");
const router = express.Router();
const Store = require("../models/Store");
const { protect, adminOnly } = require("../middleware/auth");

// GET /api/store/:slug  — public, used by frontend to load store config
router.get("/:slug", async (req, res) => {
  try {
    const store = await Store.findOne({ storeSlug: req.params.slug, isActive: true }).select(
      "-payment.razorpayKeySecret"
    );
    if (!store) return res.status(404).json({ message: "Store not found" });
    res.json(store);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/store  — create store (called by webG when user fills form)
router.post("/", protect, async (req, res) => {
  try {
    const { storeName, storeSlug, ...rest } = req.body;
    const slugExists = await Store.findOne({ storeSlug: storeSlug.toLowerCase() });
    if (slugExists) return res.status(400).json({ message: "Store slug already taken" });

    const store = await Store.create({
      storeName,
      storeSlug: storeSlug.toLowerCase(),
      ownerId: req.user._id,
      ...rest,
    });
    res.status(201).json(store);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/store/:id  — update store config
router.put("/:id", protect, async (req, res) => {
  try {
    const store = await Store.findById(req.params.id);
    if (!store) return res.status(404).json({ message: "Store not found" });
    if (store.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    const updated = await Store.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).select("-payment.razorpayKeySecret");
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/store/:id
router.delete("/:id", protect, async (req, res) => {
  try {
    const store = await Store.findById(req.params.id);
    if (!store) return res.status(404).json({ message: "Store not found" });
    if (store.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    await store.deleteOne();
    res.json({ message: "Store deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
