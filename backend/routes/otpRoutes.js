
import express from "express";

// Import OTP controller functions
import {
  sendOtp,
  verifyOtpController,
} from "../controller/otpController.js";
import validateRequest from "../middleware/validateMiddleware.js";
import {
  sendOtpBodySchema,
  verifyOtpBodySchema,
} from "../validators/otpValidator.js";

const router = express.Router();

// SEND OTP ROUTE
router.post("/send-otp", validateRequest({ body: sendOtpBodySchema }), sendOtp);

// VERIFY OTP ROUTE
router.post(
  "/verify-otp",
  validateRequest({ body: verifyOtpBodySchema }),
  verifyOtpController
);

export default router;
