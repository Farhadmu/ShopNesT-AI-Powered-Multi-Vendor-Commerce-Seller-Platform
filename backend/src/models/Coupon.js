const mongoose = require("mongoose");

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    store: { type: mongoose.Schema.Types.ObjectId, ref: "Store", default: null }, // null = platform-wide
    type: { type: String, enum: ["PERCENTAGE", "FIXED"], required: true },
    value: { type: Number, required: true },
    minPurchase: { type: Number, default: 0 },
    maxDiscount: { type: Number, default: null },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", default: null },
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", default: null },
    firstOrderOnly: { type: Boolean, default: false },
    usageLimit: { type: Number, default: null },
    usedCount: { type: Number, default: 0 },
    startsAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Coupon", couponSchema);
