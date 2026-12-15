
import express from "express";

import protect from "../middleware/authMiddleware.js";
import validateRequest from "../middleware/validateMiddleware.js";
import { wishlistProductIdParamSchema } from "../validators/wishlistValidator.js";

import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from "../controller/wishlistController.js";

const router = express.Router();

// Get wishlist
router.get("/", protect, getWishlist);

// Add product
router.post(
  "/:productId",
  protect,
  validateRequest({ params: wishlistProductIdParamSchema }),
  addToWishlist
);

// Remove product
router.delete(
  "/:productId",
  protect,
  validateRequest({ params: wishlistProductIdParamSchema }),
  removeFromWishlist
);

export default router;
