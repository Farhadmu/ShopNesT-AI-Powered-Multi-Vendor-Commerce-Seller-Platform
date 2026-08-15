const mongoose = require("mongoose");

const returnRequestSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
    orderItemId: { type: mongoose.Schema.Types.ObjectId, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["RETURN", "REFUND", "REPLACEMENT"], required: true },
    reason: { type: String, required: true },
    images: [{ type: String }],
    status: {
      type: String,
      enum: ["REQUESTED", "APPROVED", "PICKUP", "RECEIVED", "REFUNDED", "REJECTED"],
      default: "REQUESTED",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ReturnRequest", returnRequestSchema);
