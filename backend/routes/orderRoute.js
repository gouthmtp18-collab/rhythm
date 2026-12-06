
const express = require("express");

const router = express.Router();

const {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
  cancelMyOrder,
  requestReturnOrder,
  updateReturnStatus,
} = require("../controller/orderController");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

// CUSTOMER ROUTES

// Create order - logged-in users
router.post("/", authMiddleware, createOrder);

// Get all orders of logged-in customer
router.get("/my-orders", authMiddleware, getMyOrders);

// Cancel order - customer only
router.put("/:id/cancel", authMiddleware, cancelMyOrder);

// Request return - customer only
router.put("/:id/return", authMiddleware, requestReturnOrder);

// ADMIN ROUTES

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

// Update return status - admin only
router.put(
  "/:id/return-status",
  authMiddleware,
  adminMiddleware,
  updateReturnStatus
);

module.exports = router;
