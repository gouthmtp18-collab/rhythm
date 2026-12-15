import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";
import upload from "../middleware/imageMiddleware.js";
import validateRequest from "../middleware/validateMiddleware.js";
import {
  cancelReturnBodySchema,
  completeReturnRefundBodySchema,
  confirmWarehouseBodySchema,
  createReturnBodySchema,
  decideReturnBodySchema,
  initiateReturnRefundBodySchema,
  inspectReturnBodySchema,
  updatePickupBodySchema,
} from "../validators/returnValidator.js";

import {
  createReturnRequest,
  getMyReturns,
  getReturnById,
  cancelMyReturn,
  getAllReturnsAdmin,
  decideReturnRequest,
  updatePickupAndShipping,
  confirmWarehouseReceipt,
  inspectReturnedProduct,
  initiateReturnRefund,
  completeReturnRefund,
} from "../controller/returnController.js";

const router = express.Router();

// CUSTOMER ROUTES

router.post(
  "/",
  authMiddleware,
  upload.array("images", 5),
  validateRequest({ body: createReturnBodySchema }),
  createReturnRequest
);

router.get("/my-returns", authMiddleware, getMyReturns);

router.put(
  "/:id/cancel",
  authMiddleware,
  validateRequest({ body: cancelReturnBodySchema }),
  cancelMyReturn
);

// ADMIN ROUTES

router.get(
  "/admin/all",
  authMiddleware,
  adminMiddleware,
  getAllReturnsAdmin
);

router.get(
  "/admin/:id",
  authMiddleware,
  adminMiddleware,
  getReturnById
);

router.put(
  "/admin/:id/decision",
  authMiddleware,
  adminMiddleware,
  validateRequest({ body: decideReturnBodySchema }),
  decideReturnRequest
);

router.put(
  "/admin/:id/pickup",
  authMiddleware,
  adminMiddleware,
  validateRequest({ body: updatePickupBodySchema }),
  updatePickupAndShipping
);

router.put(
  "/admin/:id/warehouse-receive",
  authMiddleware,
  adminMiddleware,
  validateRequest({ body: confirmWarehouseBodySchema }),
  confirmWarehouseReceipt
);

router.put(
  "/admin/:id/inspect",
  authMiddleware,
  adminMiddleware,
  validateRequest({ body: inspectReturnBodySchema }),
  inspectReturnedProduct
);

router.put(
  "/admin/:id/refund/initiate",
  authMiddleware,
  adminMiddleware,
  validateRequest({ body: initiateReturnRefundBodySchema }),
  initiateReturnRefund
);

router.put(
  "/admin/:id/refund/complete",
  authMiddleware,
  adminMiddleware,
  validateRequest({ body: completeReturnRefundBodySchema }),
  completeReturnRefund
);

// CUSTOMER OR ADMIN SINGLE RETURN / TRACKING ROUTE
router.get("/:id", authMiddleware, getReturnById);

export default router;

