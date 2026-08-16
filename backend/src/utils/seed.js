// Seeds demo data for local development.
// Run with: npm run seed
//
// NOTE: user passwords are created directly against the User table for
// simplicity. Because better-auth manages Account rows (with its own hashed
// password) separately from User, prefer signing up through
// POST /api/auth/sign-up/email for real login testing — this script mainly
// exists to populate stores/categories/products quickly.

require("dotenv").config();
const prisma = require("../lib/prisma");

async function main() {
  console.log("Seeding ShopNest (PostgreSQL) ...");

  const admin = await prisma.user.upsert({
    where: { email: "admin@shopnest.dev" },
    update: {},
    create: { name: "ShopNest Admin", email: "admin@shopnest.dev", role: "ADMIN", emailVerified: true },
  });

  const sellerUser = await prisma.user.upsert({
    where: { email: "seller@shopnest.dev" },
    update: {},
    create: { name: "Tech World", email: "seller@shopnest.dev", role: "SELLER", emailVerified: true },
  });

  const customer = await prisma.user.upsert({
    where: { email: "customer@shopnest.dev" },
    update: {},
    create: { name: "Demo Customer", email: "customer@shopnest.dev", role: "CUSTOMER", emailVerified: true },
  });

  const store = await prisma.store.upsert({
    where: { ownerId: sellerUser.id },
    update: {},
    create: {
      ownerId: sellerUser.id,
      name: "Tech World",
      slug: "tech-world",
      description: "Your one-stop shop for gadgets and electronics.",
      verificationStatus: "APPROVED",
    },
  });

  const electronics = await prisma.category.upsert({
    where: { slug: "electronics" },
    update: {},
    create: { name: "Electronics", slug: "electronics" },
  });

  const fashion = await prisma.category.upsert({
    where: { slug: "fashion" },
    update: {},
    create: { name: "Fashion", slug: "fashion" },
  });

  await prisma.product.upsert({
    where: { slug: "wireless-headphones-demo" },
    update: {},
    create: {
      storeId: store.id,
      categoryId: electronics.id,
      title: "Wireless Headphones",
      slug: "wireless-headphones-demo",
      shortDescription: "Comfortable over-ear wireless headphones with long battery life.",
      description: "Great for gaming and music, with 30 hours of battery life and active noise cancellation.",
      images: [],
      brand: "SoundMax",
      price: 4500,
      discountPrice: 3999,
      stock: 50,
      tags: ["gaming", "music", "wireless"],
      status: "APPROVED",
    },
  });

  await prisma.product.upsert({
    where: { slug: "cotton-tshirt-demo" },
    update: {},
    create: {
      storeId: store.id,
      categoryId: fashion.id,
      title: "Classic Cotton T-Shirt",
      slug: "cotton-tshirt-demo",
      shortDescription: "Soft, breathable everyday cotton t-shirt.",
      description: "100% cotton t-shirt available in multiple sizes and colors.",
      images: [],
      brand: "ShopNest Basics",
      price: 650,
      stock: 200,
      tags: ["casual", "cotton"],
      status: "APPROVED",
    },
  });

  console.log({ admin: admin.email, seller: sellerUser.email, customer: customer.email, store: store.slug });
  console.log("Seed complete.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
