const mongoose = require("mongoose");

const variantSchema = new mongoose.Schema(
  {
    name: String, // e.g. "Color: Black / Size: M"
    sku: String,
    price: Number,
    stock: { type: Number, default: 0 },
    image: String,
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    store: { type: mongoose.Schema.Types.ObjectId, ref: "Store", required: true },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    shortDescription: { type: String, default: "" },
    description: { type: String, default: "" },
    images: [{ type: String }],
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    brand: { type: String, default: "" },
    price: { type: Number, required: true },
    discountPrice: { type: Number, default: null },
    stock: { type: Number, default: 0 },
    variants: [variantSchema],
    specifications: [{ key: String, value: String }],
    tags: [{ type: String }],
    seo: {
      title: String,
      description: String,
      keywords: [String],
    },
    rating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    salesCount: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.index({ title: "text", description: "text", tags: "text", brand: "text" });

module.exports = mongoose.model("Product", productSchema);
