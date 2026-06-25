const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const Razorpay = require("razorpay");
const Store = require("../models/Store");
const Order = require("../models/Order");

// ── Helper: get Razorpay instance for a store ─────────────────
const getRazorpayInstance = async (storeId) => {
  const store = await Store.findById(storeId);
  if (!store) throw new Error("Store not found");

  const keyId = store.payment.razorpayKeyId || process.env.RAZORPAY_KEY_ID;
  const keySecret = store.payment.razorpayKeySecret || process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) throw new Error("Razorpay keys not configured for this store");

  return new Razorpay({ key_id: keyId, key_secret: keySecret });
};

// POST /api/payment/create-order
// Creates a Razorpay order — called before showing payment modal
router.post("/create-order", async (req, res) => {
  try {
    const { storeId, amount, currency = "INR", orderId } = req.body;
    const razorpay = await getRazorpayInstance(storeId);

    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(amount * 100), // in paise
      currency,
      receipt: `webg_${orderId || Date.now()}`,
    });

    res.json({
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/payment/verify
// Verifies Razorpay signature after payment — marks order as paid
router.post("/verify", async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId, storeId } =
      req.body;

    const store = await Store.findById(storeId);
    const keySecret = store?.payment?.razorpayKeySecret || process.env.RAZORPAY_KEY_SECRET;

    // Signature verification
    const expectedSig = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expectedSig !== razorpay_signature) {
      return res.status(400).json({ message: "Payment signature mismatch. Possible fraud." });
    }

    // Update order in DB
    const order = await Order.findByIdAndUpdate(
      orderId,
      {
        paymentStatus: "paid",
        orderStatus: "confirmed",
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
      },
      { new: true }
    );

    if (!order) return res.status(404).json({ message: "Order not found" });

    res.json({ message: "Payment verified successfully", order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/payment/webhook
// Razorpay webhook for async payment events (optional but recommended)
router.post("/webhook", express.raw({ type: "application/json" }), async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (webhookSecret) {
      const signature = req.headers["x-razorpay-signature"];
      const expectedSig = crypto
        .createHmac("sha256", webhookSecret)
        .update(req.body)
        .digest("hex");
      if (signature !== expectedSig) return res.status(400).json({ message: "Invalid webhook" });
    }

    const event = JSON.parse(req.body);
    if (event.event === "payment.failed") {
      const paymentId = event.payload.payment.entity.id;
      await Order.findOneAndUpdate(
        { razorpayPaymentId: paymentId },
        { paymentStatus: "failed", orderStatus: "placed" }
      );
    }

    res.json({ received: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
