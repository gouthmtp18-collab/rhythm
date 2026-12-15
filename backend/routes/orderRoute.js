
import express from "express";

import {
  createOrder,
  getRazorpayKey,
  createRazorpayOrder,
  verifyRazorpayPayment,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  cancelMyOrder,
  initiateCancellationRefund,
  completeCancellationRefund,
  requestReturnOrder,
  updateReturnStatus,
  downloadInvoice,
} from "../controller/orderController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";
import validateRequest from "../middleware/validateMiddleware.js";
import {
  cancelOrderBodySchema,
  completeCancellationRefundBodySchema,
  createOrderBodySchema,
  createRazorpayOrderBodySchema,
  initiateCancellationRefundBodySchema,
  orderIdParamSchema,
  requestReturnOrderBodySchema,
  updateOrderStatusBodySchema,
  updateReturnStatusBodySchema,
  verifyRazorpayBodySchema,
} from "../validators/orderValidator.js";

const router = express.Router();

// CUSTOMER ROUTES

// Create order - logged-in users
router.post(
  "/",
  authMiddleware,
  validateRequest({ body: createOrderBodySchema }),
  createOrder
);

// Razorpay online payment routes
router.get("/razorpay/key", authMiddleware, getRazorpayKey);
router.post(
  "/razorpay/create-order",
  authMiddleware,
  validateRequest({ body: createRazorpayOrderBodySchema }),
  createRazorpayOrder
);
router.post(
  "/razorpay/verify",
  authMiddleware,
  validateRequest({ body: verifyRazorpayBodySchema }),
  verifyRazorpayPayment
);

// Get all orders of logged-in customer
router.get("/my-orders", authMiddleware, getMyOrders);

// Request / execute cancellation - customer only
router.post(
  "/:id/cancel-request",
  authMiddleware,
  validateRequest({ params: orderIdParamSchema, body: cancelOrderBodySchema }),
  cancelMyOrder
);
router.put(
  "/:id/cancel",
  authMiddleware,
  validateRequest({ params: orderIdParamSchema, body: cancelOrderBodySchema }),
  cancelMyOrder
);

// Download PDF invoice (owner or admin)
router.get("/:id/invoice", authMiddleware, downloadInvoice);

// Legacy single-order return endpoint (kept compatible)
router.put(
  "/:id/return",
  authMiddleware,
  validateRequest({
    params: orderIdParamSchema,
    body: requestReturnOrderBodySchema,
  }),
  requestReturnOrder
);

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
  validateRequest({
    params: orderIdParamSchema,
    body: updateOrderStatusBodySchema,
  }),
  updateOrderStatus
);

// Cancellation refund workflow - admin only
router.put(
  "/:id/cancel/refund-initiate",
  authMiddleware,
  adminMiddleware,
  validateRequest({
    params: orderIdParamSchema,
    body: initiateCancellationRefundBodySchema,
  }),
  initiateCancellationRefund
);

router.put(
  "/:id/cancel/refund-complete",
  authMiddleware,
  adminMiddleware,
  validateRequest({
    params: orderIdParamSchema,
    body: completeCancellationRefundBodySchema,
  }),
  completeCancellationRefund
);

// Legacy return status endpoint - admin only
router.put(
  "/:id/return-status",
  authMiddleware,
  adminMiddleware,
  validateRequest({
    params: orderIdParamSchema,
    body: updateReturnStatusBodySchema,
  }),
  updateReturnStatus
);

export default router;
