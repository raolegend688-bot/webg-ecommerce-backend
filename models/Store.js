const mongoose = require("mongoose");

const StoreSchema = new mongoose.Schema(
  {
    // ── Identity ──────────────────────────────────────────────
    storeName: { type: String, required: true, trim: true },
    storeSlug: { type: String, required: true, unique: true, lowercase: true },
    logoUrl: { type: String, default: "" },
    tagline: { type: String, default: "" },

    // ── Branding ──────────────────────────────────────────────
    theme: {
      primaryColor: { type: String, default: "#6366f1" },
      accentColor: { type: String, default: "#f59e0b" },
      bgColor: { type: String, default: "#ffffff" },
      textColor: { type: String, default: "#111827" },
      fontFamily: { type: String, default: "Inter" },
    },

    // ── Contact & Social ──────────────────────────────────────
    contact: {
      email: { type: String, default: "" },
      phone: { type: String, default: "" },
      address: { type: String, default: "" },
    },
    social: {
      instagram: { type: String, default: "" },
      facebook: { type: String, default: "" },
      twitter: { type: String, default: "" },
    },

    // ── Payment ───────────────────────────────────────────────
    payment: {
      razorpayKeyId: { type: String, default: "" },
      razorpayKeySecret: { type: String, default: "" }, // stored encrypted in prod
      currency: { type: String, default: "INR" },
    },

    // ── Categories ───────────────────────────────────────────
    categories: [{ type: String, trim: true }],

    // ── Owner (links to webG user) ────────────────────────────
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Store", StoreSchema);
