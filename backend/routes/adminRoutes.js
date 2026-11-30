
const express = require("express");
const router = express.Router();

const {
  adminLogin,
  getTotalProducts,
} = require("../controller/adminController");

// Admin login
router.post("/login", adminLogin);

// Get total products
router.get("/total-products", getTotalProducts);

module.exports = router;
