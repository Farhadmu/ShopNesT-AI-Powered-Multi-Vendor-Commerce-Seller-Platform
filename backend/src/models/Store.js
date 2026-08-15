const mongoose = require("mongoose");

const storeSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: "" },
    logo: { type: String, default: "" },
    banner: { type: String, default: "" },
    businessInfo: {
      ownerName: String,
      contactEmail: String,
      contactPhone: String,
      businessName: String,
      businessAddress: String,
      documents: [String],
    },
    verificationStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"],
      default: "PENDING",
    },
    policies: {
      returnPolicy: String,
      shippingPolicy: String,
    },
    rating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    followerCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Store", storeSchema);
