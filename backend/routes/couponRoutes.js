import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";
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
router.post("/validate", authMiddleware, validateCoupon);

// Admin routes
router.get("/admin", authMiddleware, adminMiddleware, getAllCoupons);
router.post("/admin", authMiddleware, adminMiddleware, createCoupon);
router.put("/admin/:id", authMiddleware, adminMiddleware, updateCoupon);
router.delete("/admin/:id", authMiddleware, adminMiddleware, deleteCoupon);

export default router;
