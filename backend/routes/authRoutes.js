
const express = require("express");

const router = express.Router();

const {
  signup,
  login,
  forgotPassword,
  resetPassword,
  updateProfile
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

// Update Profile Photo
router.put(
  "/profile",
  authMiddleware,
  updateProfile
);

module.exports = router;
