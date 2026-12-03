
const express = require("express");

const router = express.Router();

const {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
} = require("../controller/orderController");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

// ========================================
// CUSTOMER ROUTES
// ========================================

// Create order - logged-in users
router.post("/", authMiddleware, createOrder);

// Get all orders of logged-in customer
router.get("/my-orders", authMiddleware, getMyOrders);

// ========================================
// ADMIN ROUTES
// ========================================

// Get all orders - admin only
router.get(
  "/admin",
  authMiddleware,
  adminMiddleware,
  getAllOrders
);

// Update order status - admin only
router.put(
  "/:id/status",
  authMiddleware,
  adminMiddleware,
  updateOrderStatus
);

module.exports = router;
