const express = require("express");
const { protect } = require("../middleware/auth");
const prisma = require("../lib/prisma");

const router = express.Router();

// All of register / login / logout / google / session refresh etc. are handled
// by better-auth itself under /api/auth/* (the wildcard handler is mounted
// directly in server.js, ahead of express.json() — see betterAuthHandler
// export in src/lib/auth.js). See: POST /api/auth/sign-up/email,
// POST /api/auth/sign-in/email, POST /api/auth/sign-out,
// GET /api/auth/get-session, GET /api/auth/sign-in/google ...
//
// This router only carries the extra /api/auth/me endpoints below, and is
// mounted BEFORE the better-auth wildcard in server.js so it takes priority.

// Kept for parity with the old API surface the frontend/team already expects.
router.get("/me", protect, (req, res) => {
  res.status(200).json({ success: true, data: req.user });
});

// Update the extra ShopNest profile fields better-auth doesn't manage itself.
router.patch("/me", protect, async (req, res, next) => {
  try {
    const { name, phone, addresses } = req.body;
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(name !== undefined && { name }),
        ...(phone !== undefined && { phone }),
        ...(addresses !== undefined && { addresses }),
      },
    });
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
