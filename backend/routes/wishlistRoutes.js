
import express from "express";

import protect from "../middleware/authMiddleware.js";

import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from "../controller/wishlistController.js";

const router = express.Router();

// Get wishlist
router.get("/", protect, getWishlist);

// Add product
router.post("/:productId", protect, addToWishlist);

// Remove product
router.delete("/:productId", protect, removeFromWishlist);

export default router;
