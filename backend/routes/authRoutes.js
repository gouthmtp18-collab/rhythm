
import express from "express";

import {
  signup,
  login,
  googleAuth,
  getGoogleAuthConfig,
  forgotPassword,
  resetPassword,
  updateProfile,
  uploadProfilePhoto,
  getProfile,
} from "../controller/authController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/imageMiddleware.js";

const router = express.Router();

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

// Update Profile
router.put(
  "/profile",
  authMiddleware,
  updateProfile
);

// Upload Profile Photo to AWS S3
router.post(
  "/profile/photo",
  authMiddleware,
  upload.single("image"),
  uploadProfilePhoto
);

export default router;
