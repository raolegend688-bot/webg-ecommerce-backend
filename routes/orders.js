const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const Store = require("../models/Store");
const { protect } = require("../middleware/auth");

// POST /api/orders  — place a new order (public, no auth needed)
router.post("/", async (req, res) => {
  try {
    const { storeId, customer, shippingAddress, items, subtotal, shippingCharge, discount, totalAmount, notes } =
      req.body;

    // Validate store exists
    const store = await Store.findById(storeId);
    if (!store) return res.status(404).json({ message: "Store not found" });

    const order = await Order.create({
      storeId,
      customer,
      shippingAddress,
      items,
      subtotal,
      shippingCharge: shippingCharge || 0,
      discount: discount || 0,
      totalAmount,
      notes,
      paymentStatus: "pending",
      orderStatus: "placed",
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/orders?storeId=  — get all orders for a store (owner only)
router.get("/", protect, async (req, res) => {
  try {
    const { storeId, status, page = 1, limit = 20 } = req.query;
    if (!storeId) return res.status(400).json({ message: "storeId required" });

    // Verify ownership
    const store = await Store.findById(storeId);
    if (!store || store.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const filter = { storeId };
    if (status) filter.orderStatus = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [orders, total] = await Promise.all([
      Order.find(filter).skip(skip).limit(Number(limit)).sort({ createdAt: -1 }),
      Order.countDocuments(filter),
    ]);

    res.json({ orders, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/orders/:id  — single order
router.get("/:id", async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate("storeId", "storeName");
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/orders/:id/status  — update order status (store owner only)
router.put("/:id/status", protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    const store = await Store.findById(order.storeId);
    if (!store || store.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    order.orderStatus = req.body.orderStatus || order.orderStatus;
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
