import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";
import validateRequest from "../middleware/validateMiddleware.js";
import {
  couponIdParamSchema,
  createCouponBodySchema,
  updateCouponBodySchema,
  validateCouponBodySchema,
} from "../validators/couponValidator.js";
import {
  getAvailableCoupons,
  validateCoupon,
  getAllCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} from "../controller/couponController.js";

const router = express.Router();

// Customer routes
router.get("/available", authMiddleware, getAvailableCoupons);
router.post(
  "/validate",
  authMiddleware,
  validateRequest({ body: validateCouponBodySchema }),
  validateCoupon
);

// Admin routes
router.get("/admin", authMiddleware, adminMiddleware, getAllCoupons);
router.post(
  "/admin",
  authMiddleware,
  adminMiddleware,
  validateRequest({ body: createCouponBodySchema }),
  createCoupon
);
router.put(
  "/admin/:id",
  authMiddleware,
  adminMiddleware,
  validateRequest({ params: couponIdParamSchema, body: updateCouponBodySchema }),
  updateCoupon
);
router.delete(
  "/admin/:id",
  authMiddleware,
  adminMiddleware,
  validateRequest({ params: couponIdParamSchema }),
  deleteCoupon
);

export default router;
