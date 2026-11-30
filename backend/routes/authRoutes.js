
const express = require("express");

const router = express.Router();

const {
  signup,
  login,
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
