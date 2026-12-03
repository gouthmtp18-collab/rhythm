
const express = require("express");
const router = express.Router();

const {
  adminLogin,
  getTotalProducts,
} = require("../controller/adminController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

// Admin login
router.post("/login", adminLogin);

// Get total products (Admin only)
router.get("/total-products", authMiddleware, adminMiddleware, getTotalProducts);

module.exports = router;
