
const express = require("express");

const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} = require("../controllers/wishlistController");

// Get wishlist
router.get("/", protect, getWishlist);

// Add product
router.post("/:productId", protect, addToWishlist);

// Remove product
router.delete("/:productId", protect, removeFromWishlist);

module.exports = router;
