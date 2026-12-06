const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const upload = require("../middleware/imageMiddleware");

const {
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
} = require("../controller/returnController");

// CUSTOMER ROUTES

router.post(
  "/",
  authMiddleware,
  upload.array("images", 5),
  createReturnRequest
);

router.get("/my-returns", authMiddleware, getMyReturns);

router.put("/:id/cancel", authMiddleware, cancelMyReturn);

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
  decideReturnRequest
);

router.put(
  "/admin/:id/pickup",
  authMiddleware,
  adminMiddleware,
  updatePickupAndShipping
);

router.put(
  "/admin/:id/warehouse-receive",
  authMiddleware,
  adminMiddleware,
  confirmWarehouseReceipt
);

router.put(
  "/admin/:id/inspect",
  authMiddleware,
  adminMiddleware,
  inspectReturnedProduct
);

router.put(
  "/admin/:id/refund/initiate",
  authMiddleware,
  adminMiddleware,
  initiateReturnRefund
);

router.put(
  "/admin/:id/refund/complete",
  authMiddleware,
  adminMiddleware,
  completeReturnRefund
);

// CUSTOMER OR ADMIN SINGLE RETURN / TRACKING ROUTE
router.get("/:id", authMiddleware, getReturnById);

module.exports = router;

