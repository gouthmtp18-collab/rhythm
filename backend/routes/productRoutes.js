
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Product = require("../models/Product");
const upload = require("../middleware/imageMiddleware");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const {
  createProduct,
  deleteProduct,
  updateProduct,
} = require("../controller/productController");

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET all products or search products
router.get("/", async (req, res) => {
  try {
    const rawSearch = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const filter = rawSearch
      ? {
          $or: [
            { name: { $regex: escapeRegex(rawSearch), $options: "i" } },
            { brand: { $regex: escapeRegex(rawSearch), $options: "i" } },
            { category: { $regex: escapeRegex(rawSearch), $options: "i" } },
          ],
        }
      : {};

    const products = await Product.find(filter);

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Product search error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
});

// POST - Add a new product with an image (Admin only)
router.post("/", authMiddleware, adminMiddleware, upload.single("image"), createProduct);

// UPDATE product using numeric ID or MongoDB _id (Admin only)
router.put("/:id", authMiddleware, adminMiddleware, upload.single("image"), updateProduct);

// DELETE product using numeric ID or MongoDB _id (Admin only)
router.delete("/:id", authMiddleware, adminMiddleware, deleteProduct);

// GET single product by numeric ID or MongoDB _id
router.get("/:id", async (req, res) => {
  try {
    const paramId = req.params.id;
    let product = null;

    if (mongoose.Types.ObjectId.isValid(paramId)) {
      product = await Product.findById(paramId);
    }

    if (!product) {
      const numericId = Number(paramId);
      if (Number.isInteger(numericId) && numericId > 0) {
        product = await Product.findOne({ id: numericId });
      } else if (!mongoose.Types.ObjectId.isValid(paramId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid product ID",
        });
      }
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    console.error("Fetch single product error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch product",
    });
  }
});

module.exports = router;
