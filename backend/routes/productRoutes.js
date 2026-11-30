
const express = require("express");
const router = express.Router();

const Product = require("../models/Product");
const upload = require("../middleware/imageMiddleware");

const {
  createProduct,
  deleteProduct,
  updateProduct,
} = require("../controller/productController");
// GET all products or search products
router.get("/", async (req, res) => {
  try {
    const search = req.query.search || "";

    const products = await Product.find({
      $or: [
        { name: { $regex: search, $options: "i" } },
        { brand: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
      ],
    });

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

// POST - Add a new product with an image
router.post("/", upload.single("image"), createProduct);
// UPDATE product using numeric ID
router.put("/:id", upload.single("image"), updateProduct);

// DELETE product using numeric ID
router.delete("/:id", deleteProduct);

// GET single product by numeric ID
router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findOne({
      id: Number(req.params.id),
    });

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
    res.status(500).json({
      success: false,
      message: "Failed to fetch product",
    });
  }
});

module.exports = router;
