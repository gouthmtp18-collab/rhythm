
const express = require("express");

const router = express.Router();

const {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  cancelMyOrder,
  initiateCancellationRefund,
  completeCancellationRefund,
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

// Request / execute cancellation - customer only
router.post("/:id/cancel-request", authMiddleware, cancelMyOrder);
router.put("/:id/cancel", authMiddleware, cancelMyOrder);

// Legacy single-order return endpoint (kept compatible)
router.put("/:id/return", authMiddleware, requestReturnOrder);

// ADMIN ROUTES

// Get all orders - admin only
router.get(
  "/admin",
  authMiddleware,
  adminMiddleware,
  getAllOrders
);

// Get single order (owner or admin)
router.get("/:id", authMiddleware, getOrderById);

// Update order status - admin only
router.put(
  "/:id/status",
  authMiddleware,
  adminMiddleware,
  updateOrderStatus
);

// Cancellation refund workflow - admin only
router.put(
  "/:id/cancel/refund-initiate",
  authMiddleware,
  adminMiddleware,
  initiateCancellationRefund
);

router.put(
  "/:id/cancel/refund-complete",
  authMiddleware,
  adminMiddleware,
  completeCancellationRefund
);

// Legacy return status endpoint - admin only
router.put(
  "/:id/return-status",
  authMiddleware,
  adminMiddleware,
  updateReturnStatus
);

module.exports = router;
