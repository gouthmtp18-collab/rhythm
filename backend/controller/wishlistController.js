
const mongoose = require("mongoose");

const Wishlist = require("../models/wishlist");
const Product = require("../models/Product");

// Get logged-in user's ID
const getUserId = (req) => {
  return req.user?.id || req.user?._id || req.user?.userId;
};

// GET: Get logged-in user's wishlist
const getWishlist = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login to access your wishlist",
      });
    }

    let wishlist = await Wishlist.findOne({
      user: userId,
    }).populate("products");

    // Create wishlist if it does not exist
    if (!wishlist) {
      wishlist = await Wishlist.create({
        user: userId,
        products: [],
      });
    }

    // Filter out any deleted product references and persist cleanup if needed
    const validProducts = (wishlist.products || []).filter(Boolean);

    return res.status(200).json({
      success: true,
      wishlist: validProducts,
    });
  } catch (error) {
    console.error("Get wishlist error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load wishlist",
    });
  }
};

// POST: Add product to wishlist
const addToWishlist = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { productId } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login first",
      });
    }

    // Validate product ID
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    // Check product exists
    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // Find or create wishlist
    let wishlist = await Wishlist.findOne({
      user: userId,
    });

    if (!wishlist) {
      wishlist = await Wishlist.create({
        user: userId,
        products: [productId],
      });
    } else {
      // Prevent duplicate products
      const alreadyAdded = wishlist.products.some(
        (id) => id.toString() === productId
      );

      if (alreadyAdded) {
        return res.status(400).json({
          success: false,
          message: "Product is already in your wishlist",
        });
      }

      wishlist.products.push(productId);

      await wishlist.save();
    }

    await wishlist.populate("products");

    return res.status(200).json({
      success: true,
      message: "Product added to wishlist",
      wishlist: (wishlist.products || []).filter(Boolean),
    });
  } catch (error) {
    console.error("Add wishlist error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to add product to wishlist",
    });
  }
};

// DELETE: Remove product from wishlist
const removeFromWishlist = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { productId } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login first",
      });
    }

    // Validate product ID
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const wishlist = await Wishlist.findOne({
      user: userId,
    });

    if (!wishlist) {
      return res.status(404).json({
        success: false,
        message: "Wishlist not found",
      });
    }

    const productExists = wishlist.products.some(
      (id) => id.toString() === productId
    );

    if (!productExists) {
      return res.status(404).json({
        success: false,
        message: "Product is not in your wishlist",
      });
    }

    // Remove product
    wishlist.products = wishlist.products.filter(
      (id) => id.toString() !== productId
    );

    await wishlist.save();
    await wishlist.populate("products");

    return res.status(200).json({
      success: true,
      message: "Product removed from wishlist",
      wishlist: (wishlist.products || []).filter(Boolean),
    });
  } catch (error) {
    console.error("Remove wishlist error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to remove product from wishlist",
    });
  }
};

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
};
