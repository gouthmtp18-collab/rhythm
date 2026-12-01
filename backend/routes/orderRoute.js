
const express = require("express");

const router = express.Router();

const {
  createOrder,
  createRazorpayOrder,
  verifyRazorpayPayment,
} = require("../controller/orderController");

const authMiddleware = require("../middleware/authMiddleware");

// Existing COD order route
router.post("/", authMiddleware, createOrder);

// Create Razorpay payment order
router.post(
  "/create-razorpay-order",
  authMiddleware,
  createRazorpayOrder
);

// Verify Razorpay payment
router.post(
  "/verify-razorpay-payment",
  authMiddleware,
  verifyRazorpayPayment
);

module.exports = router;
