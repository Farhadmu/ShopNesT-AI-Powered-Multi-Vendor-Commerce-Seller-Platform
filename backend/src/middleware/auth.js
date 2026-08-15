const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Verifies JWT from cookie or Authorization header, attaches req.user
const protect = async (req, res, next) => {
  try {
    const cookieName = process.env.COOKIE_NAME || "shopnest_token";
    let token = req.cookies?.[cookieName];

    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, message: "Not authenticated" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ success: false, message: "User no longer exists" });
    }
    if (user.status === "SUSPENDED") {
      return res.status(403).json({ success: false, message: "Account suspended" });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

// Restrict route to specific roles
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "You do not have permission for this action" });
    }
    next();
  };
};

// Optional auth — attaches req.user if token valid, but doesn't block if not
const optionalAuth = async (req, res, next) => {
  try {
    const cookieName = process.env.COOKIE_NAME || "shopnest_token";
    const token = req.cookies?.[cookieName];
    if (!token) return next();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (user) req.user = user;
    next();
  } catch (err) {
    next();
  }
};

module.exports = { protect, restrictTo, optionalAuth };
