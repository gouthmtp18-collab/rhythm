const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const {
  getAvailableCoupons,
  validateCoupon,
  getAllCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} = require("../controller/couponController");

// Customer routes
router.get("/available", authMiddleware, getAvailableCoupons);
router.post("/validate", authMiddleware, validateCoupon);

// Admin routes
router.get("/admin", authMiddleware, adminMiddleware, getAllCoupons);
router.post("/admin", authMiddleware, adminMiddleware, createCoupon);
router.put("/admin/:id", authMiddleware, adminMiddleware, updateCoupon);
router.delete("/admin/:id", authMiddleware, adminMiddleware, deleteCoupon);

module.exports = router;
