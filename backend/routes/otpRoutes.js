
const express = require("express");

const router = express.Router();

// Import OTP controller functions
const {
    sendOtp,
    verifyOtpController
} = require("../controller/otpController");


// =====================================
// SEND OTP ROUTE
// =====================================

router.post("/send-otp", sendOtp);


// =====================================
// VERIFY OTP ROUTE
// =====================================

router.post("/verify-otp", verifyOtpController);


module.exports = router;
