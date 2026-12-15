
import express from "express";

import {
  adminLogin,
  getTotalProducts,
} from "../controller/adminController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// Admin login
router.post("/login", adminLogin);

// Get total products (Admin only)
router.get("/total-products", authMiddleware, adminMiddleware, getTotalProducts);

export default router;
