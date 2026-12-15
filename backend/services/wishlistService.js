import mongoose from "mongoose";
import Wishlist from "../models/wishlist.js";
import Product from "../models/Product.js";
import { ServiceError } from "./serviceError.js";

/**
 * Retrieves or initializes the customer's wishlist with populated products.
 */
const getWishlist = async (userId) => {
  if (!userId) {
    throw new ServiceError(401, "Please login to access your wishlist");
  }

  let wishlist = await Wishlist.findOne({ user: userId }).populate("products");
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, products: [] });
  }

  return (wishlist.products || []).filter(Boolean);
};

/**
 * Adds a valid catalog product to the customer's wishlist.
 */
const addToWishlist = async (userId, productId) => {
  if (!userId) {
    throw new ServiceError(401, "Please login first");
  }

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ServiceError(400, "Invalid product ID");
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new ServiceError(404, "Product not found");
  }

  let wishlist = await Wishlist.findOne({ user: userId });

  if (!wishlist) {
    wishlist = await Wishlist.create({
      user: userId,
      products: [productId],
    });
  } else {
    const alreadyAdded = wishlist.products.some(
      (id) => id.toString() === productId
    );
    if (alreadyAdded) {
      throw new ServiceError(400, "Product is already in your wishlist");
    }

    wishlist.products.push(productId);
    await wishlist.save();
  }

  await wishlist.populate("products");
  return (wishlist.products || []).filter(Boolean);
};

/**
 * Removes a product from the customer's wishlist.
 */
const removeFromWishlist = async (userId, productId) => {
  if (!userId) {
    throw new ServiceError(401, "Please login first");
  }

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ServiceError(400, "Invalid product ID");
  }

  const wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    throw new ServiceError(404, "Wishlist not found");
  }

  const productExists = wishlist.products.some(
    (id) => id.toString() === productId
  );
  if (!productExists) {
    throw new ServiceError(404, "Product is not in your wishlist");
  }

  wishlist.products = wishlist.products.filter(
    (id) => id.toString() !== productId
  );
  await wishlist.save();
  await wishlist.populate("products");

  return (wishlist.products || []).filter(Boolean);
};

export { getWishlist, addToWishlist, removeFromWishlist };
export default { getWishlist, addToWishlist, removeFromWishlist };
