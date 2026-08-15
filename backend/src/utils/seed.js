/**
 * Seeds the database with demo data: an admin, a seller with a store,
 * a customer, categories, and a handful of products.
 * Run with: npm run seed
 */
require("dotenv").config();
const mongoose = require("mongoose");
const slugify = require("slugify");
const connectDB = require("../config/db");

const User = require("../models/User");
const Store = require("../models/Store");
const Category = require("../models/Category");
const Product = require("../models/Product");

const seed = async () => {
  await connectDB();

  console.log("Clearing existing demo collections...");
  await Promise.all([
    User.deleteMany({}),
    Store.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
  ]);

  console.log("Creating users...");
  const admin = await User.create({
    name: "Admin User",
    email: "admin@shopnest.com",
    password: "Admin@1234",
    role: "ADMIN",
  });

  const sellerUser = await User.create({
    name: "Tech World",
    email: "seller@shopnest.com",
    password: "Seller@1234",
    role: "SELLER",
  });

  const customer = await User.create({
    name: "Demo Customer",
    email: "customer@shopnest.com",
    password: "Customer@1234",
    role: "CUSTOMER",
  });

  console.log("Creating store...");
  const store = await Store.create({
    owner: sellerUser._id,
    name: "Tech World",
    slug: "tech-world",
    description: "Your trusted electronics store.",
    verificationStatus: "APPROVED",
    rating: 4.5,
    ratingCount: 12,
  });

  console.log("Creating categories...");
  const categoryNames = ["Electronics", "Fashion", "Home & Living", "Sports", "Beauty"];
  const categories = await Category.insertMany(
    categoryNames.map((name) => ({ name, slug: slugify(name, { lower: true, strict: true }) }))
  );

  console.log("Creating products...");
  const demoProducts = [
    {
      title: "Wireless Bluetooth Headphones",
      price: 3499,
      discountPrice: 2999,
      stock: 50,
      brand: "SoundMax",
      category: categories[0]._id,
      shortDescription: "Noise-cancelling wireless headphones with 30hr battery life.",
      description: "Premium wireless headphones featuring active noise cancellation, 30-hour battery life, and crystal-clear audio — perfect for gaming, music, and calls.",
      tags: ["headphones", "wireless", "audio", "gaming"],
      specifications: [
        { key: "Battery Life", value: "30 hours" },
        { key: "Connectivity", value: "Bluetooth 5.3" },
        { key: "Weight", value: "250g" },
      ],
      images: [],
      rating: 4.4,
      ratingCount: 87,
      salesCount: 210,
    },
    {
      title: "Mechanical Gaming Keyboard",
      price: 4200,
      stock: 30,
      brand: "KeyForce",
      category: categories[0]._id,
      shortDescription: "RGB backlit mechanical keyboard with blue switches.",
      description: "A responsive mechanical keyboard built for gamers, with per-key RGB lighting and durable blue switches rated for 50 million keystrokes.",
      tags: ["keyboard", "gaming", "mechanical"],
      specifications: [
        { key: "Switch Type", value: "Blue (clicky)" },
        { key: "Backlight", value: "RGB" },
      ],
      images: [],
      rating: 4.6,
      ratingCount: 54,
      salesCount: 130,
    },
    {
      title: "Slim Fit Cotton T-Shirt",
      price: 690,
      stock: 200,
      brand: "UrbanFit",
      category: categories[1]._id,
      shortDescription: "Breathable 100% cotton t-shirt, slim fit.",
      description: "A soft, breathable everyday t-shirt made from 100% premium cotton with a modern slim fit.",
      tags: ["fashion", "t-shirt", "cotton"],
      specifications: [{ key: "Material", value: "100% Cotton" }],
      images: [],
      rating: 4.1,
      ratingCount: 33,
      salesCount: 400,
    },
    {
      title: "Non-Stick Cookware Set (5 Pcs)",
      price: 5200,
      discountPrice: 4599,
      stock: 15,
      brand: "HomeChef",
      category: categories[2]._id,
      shortDescription: "5-piece non-stick cookware set for everyday cooking.",
      description: "A complete 5-piece non-stick cookware set including frying pan, saucepan, and wok — built to last with even heat distribution.",
      tags: ["kitchen", "cookware", "home"],
      specifications: [{ key: "Pieces", value: "5" }, { key: "Coating", value: "Non-stick ceramic" }],
      images: [],
      rating: 4.3,
      ratingCount: 21,
      salesCount: 60,
    },
  ];

  const createdProducts = [];
  for (const p of demoProducts) {
    const slug = `${slugify(p.title, { lower: true, strict: true })}-${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
    const product = await Product.create({ ...p, store: store._id, slug, status: "APPROVED" });
    createdProducts.push(product);
  }

  console.log("\nSeed complete!\n");
  console.log("Login credentials:");
  console.log("  Admin:    admin@shopnest.com / Admin@1234");
  console.log("  Seller:   seller@shopnest.com / Seller@1234");
  console.log("  Customer: customer@shopnest.com / Customer@1234");
  console.log(`\nCreated ${createdProducts.length} demo products in the "Tech World" store.\n`);

  await mongoose.connection.close();
  process.exit(0);
};

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
