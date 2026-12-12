const wishlistService = require("../services/wishlistService");
const { handleControllerError } = require("../services/serviceError");

// Get logged-in user's ID
const getUserId = (req) => {
  return req.user?.id || req.user?._id || req.user?.userId;
};

// GET: Get logged-in user's wishlist
const getWishlist = async (req, res) => {
  try {
    const validProducts = await wishlistService.getWishlist(getUserId(req));
    return res.status(200).json({
      success: true,
      wishlist: validProducts,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to load wishlist",
      "Get wishlist error"
    );
  }
};

// POST: Add product to wishlist
const addToWishlist = async (req, res) => {
  try {
    const wishlist = await wishlistService.addToWishlist(
      getUserId(req),
      req.params.productId
    );
    return res.status(200).json({
      success: true,
      message: "Product added to wishlist",
      wishlist,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to add product to wishlist",
      "Add wishlist error"
    );
  }
};

// DELETE: Remove product from wishlist
const removeFromWishlist = async (req, res) => {
  try {
    const wishlist = await wishlistService.removeFromWishlist(
      getUserId(req),
      req.params.productId
    );
    return res.status(200).json({
      success: true,
      message: "Product removed from wishlist",
      wishlist,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to remove product from wishlist",
      "Remove wishlist error"
    );
  }
};

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
};
