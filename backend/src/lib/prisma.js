const { PrismaClient } = require("@prisma/client");

// Avoid creating a new PrismaClient on every hot-reload in dev.
const globalForPrisma = global;

const prisma =
  globalForPrisma.__shopnestPrisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === "production" ? ["error"] : ["error", "warn"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__shopnestPrisma = prisma;
}

module.exports = prisma;
