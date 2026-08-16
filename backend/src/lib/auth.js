const { betterAuth } = require("better-auth");
const { prismaAdapter } = require("better-auth/adapters/prisma");
const prisma = require("./prisma");

// NOTE: this replaces the old custom JWT cookie flow (utils/generateToken.js +
// middleware/auth.js) end-to-end. better-auth issues and verifies its own
// session cookie/token, and exposes the extra ShopNest fields (role, status,
// phone) as additionalFields on the User model.
const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:5000",
  secret: process.env.BETTER_AUTH_SECRET,

  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  // Email + password registration/login (replaces authController.register/login)
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },

  // Google login (replaces the old authController.googleAuth handler)
  socialProviders: process.env.GOOGLE_CLIENT_ID
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        },
      }
    : undefined,

  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "CUSTOMER",
        input: true, // allow the client to send a preferred role at sign-up
      },
      status: {
        type: "string",
        defaultValue: "ACTIVE",
        input: false, // never settable by the client
      },
      phone: {
        type: "string",
        required: false,
      },
    },
  },

  // Enforce SRS §7: only CUSTOMER or SELLER may be chosen at registration —
  // ADMIN is never self-assigned, and social sign-ups always land as CUSTOMER.
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const allowedRole = user.role === "SELLER" ? "SELLER" : "CUSTOMER";
          return { data: { ...user, role: allowedRole, status: "ACTIVE" } };
        },
      },
    },
  },

  trustedOrigins: [process.env.CLIENT_URL || "http://localhost:3000"],

  advanced: {
    // Frontend (Next.js) and backend (Express) run on different ports/origins,
    // so the session cookie must be sent cross-site.
    crossSubDomainCookies: { enabled: false },
    defaultCookieAttributes: {
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    },
  },
});

module.exports = { auth };
