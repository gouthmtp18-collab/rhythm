const express = require("express");

const router = express.Router();

const {
  createOrder,
  getAllOrders,
  updateOrderStatus,
} = require("../controller/orderController");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

// Create order - logged-in users
router.post("/", authMiddleware, createOrder);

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