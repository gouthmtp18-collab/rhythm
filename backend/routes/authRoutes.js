
const express = require("express");

const router = express.Router();

const {
  signup,
  login,
  googleAuth,
  getGoogleAuthConfig,
  forgotPassword,
  resetPassword,
  updateProfile,
  getProfile
} = require("../controller/authController");

const authMiddleware = require("../middleware/authMiddleware");

// Signup
router.post("/signup", signup);

// Login
router.post("/login", login);

// Google Authentication
router.get("/google/config", getGoogleAuthConfig);
router.post("/google", googleAuth);

// Forgot Password
router.post("/forgotpassword", forgotPassword);

// Reset Password
router.post("/reset-password", resetPassword);

// Get logged-in user's profile
router.get(
  "/profile",
  authMiddleware,
  getProfile
);

// Update Profile Photo
router.put(
  "/profile",
  authMiddleware,
  updateProfile
);

module.exports = router;
