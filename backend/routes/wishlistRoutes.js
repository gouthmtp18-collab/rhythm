
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} = require("../controller/wishlistController");

// All wishlist routes require login
router.get("/", authMiddleware, getWishlist);

router.post("/:productId", authMiddleware, addToWishlist);

router.delete("/:productId", authMiddleware, removeFromWishlist);

module.exports = router;
