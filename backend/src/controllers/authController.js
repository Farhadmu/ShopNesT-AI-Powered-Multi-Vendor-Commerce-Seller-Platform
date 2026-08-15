const User = require("../models/User");
const { generateToken, setTokenCookie } = require("../utils/generateToken");

// @route POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "Name, email and password are required" });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }

    // Only allow CUSTOMER or SELLER at registration — ADMIN is never self-assigned
    const allowedRole = role === "SELLER" ? "SELLER" : "CUSTOMER";

    const user = await User.create({ name, email, password, role: allowedRole });
    const token = generateToken({ id: user._id, role: user.role });
    setTokenCookie(res, token);

    res.status(201).json({ success: true, data: user.toSafeObject(), token });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }
    if (user.status === "SUSPENDED") {
      return res.status(403).json({ success: false, message: "Account suspended" });
    }

    const token = generateToken({ id: user._id, role: user.role });
    setTokenCookie(res, token);

    res.status(200).json({ success: true, data: user.toSafeObject(), token });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/auth/google
// NOTE: expects an already-verified Google profile from the frontend's
// Firebase/Google OAuth flow — { name, email, photo, googleId }
const googleAuth = async (req, res, next) => {
  try {
    const { name, email, photo, googleId } = req.body;
    if (!email || !googleId) {
      return res.status(400).json({ success: false, message: "Missing Google profile data" });
    }

    let user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      user = await User.create({ name, email, googleId, photo, role: "CUSTOMER" });
    } else if (!user.googleId) {
      user.googleId = googleId;
      await user.save();
    }

    const token = generateToken({ id: user._id, role: user.role });
    setTokenCookie(res, token);

    res.status(200).json({ success: true, data: user.toSafeObject(), token });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/auth/logout
const logout = async (req, res) => {
  const cookieName = process.env.COOKIE_NAME || "shopnest_token";
  res.clearCookie(cookieName);
  res.status(200).json({ success: true, message: "Logged out" });
};

// @route GET /api/auth/me
const getMe = async (req, res) => {
  res.status(200).json({ success: true, data: req.user.toSafeObject() });
};

module.exports = { register, login, googleAuth, logout, getMe };
