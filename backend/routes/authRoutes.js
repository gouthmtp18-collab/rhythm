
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
import validateRequest from "../middleware/validateMiddleware.js";
import {
  forgotPasswordBodySchema,
  googleAuthBodySchema,
  loginBodySchema,
  resetPasswordBodySchema,
  signupBodySchema,
  updateProfileBodySchema,
} from "../validators/authValidator.js";

const router = express.Router();

// Signup
router.post("/signup", validateRequest({ body: signupBodySchema }), signup);

// Login
router.post("/login", validateRequest({ body: loginBodySchema }), login);

// Google Authentication
router.get("/google/config", getGoogleAuthConfig);
router.post("/google", validateRequest({ body: googleAuthBodySchema }), googleAuth);

// Forgot Password
router.post(
  "/forgotpassword",
  validateRequest({ body: forgotPasswordBodySchema }),
  forgotPassword
);

// Reset Password
router.post(
  "/reset-password",
  validateRequest({ body: resetPasswordBodySchema }),
  resetPassword
);

// Get logged-in user's profile
router.get("/profile", authMiddleware, getProfile);

// Update Profile
router.put(
  "/profile",
  authMiddleware,
  validateRequest({ body: updateProfileBodySchema }),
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
