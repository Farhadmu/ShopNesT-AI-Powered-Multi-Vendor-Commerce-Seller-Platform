const { fromNodeHeaders } = require("better-auth/node");
const { auth } = require("../lib/auth");

// Verifies the better-auth session cookie, attaches req.user + req.session
const protect = async (req, res, next) => {
  try {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });

    if (!session?.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" });
    }
    if (session.user.status === "SUSPENDED") {
      return res.status(403).json({ success: false, message: "Account suspended" });
    }

    req.user = session.user;
    req.session = session.session;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: "Invalid or expired session" });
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

// Optional auth — attaches req.user if a valid session exists, doesn't block otherwise
const optionalAuth = async (req, res, next) => {
  try {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (session?.user) req.user = session.user;
    next();
  } catch {
    next();
  }
};

module.exports = { protect, restrictTo, optionalAuth };
