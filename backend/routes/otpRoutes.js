
import express from "express";

// Import OTP controller functions
import {
  sendOtp,
  verifyOtpController,
} from "../controller/otpController.js";

const router = express.Router();


// SEND OTP ROUTE

router.post("/send-otp", sendOtp);


// VERIFY OTP ROUTE

router.post("/verify-otp", verifyOtpController);


export default router;
