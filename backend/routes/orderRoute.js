const express = require("express");

const router = express.Router();

const {
  createOrder,
  getAllOrders,
  updateOrderStatus,
} = require("../controller/orderController");

const authMiddleware = require("../middleware/authMiddleware");

// Create order
router.post("/", authMiddleware, createOrder);

// Get all orders
router.get("/admin", authMiddleware, getAllOrders);

// Update order status
router.put("/:id/status", authMiddleware, updateOrderStatus);

module.exports = router;