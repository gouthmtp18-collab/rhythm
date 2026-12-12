const express = require("express");
const router = express.Router();

const upload = require("../middleware/imageMiddleware");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const {
  getAllProducts,
  getProductById,
  createProduct,
  deleteProduct,
  updateProduct,
} = require("../controller/productController");

// GET all products or search products
router.get("/", getAllProducts);

// POST - Add a new product with an image (Admin only)
router.post("/", authMiddleware, adminMiddleware, upload.single("image"), createProduct);

// UPDATE product using numeric ID or MongoDB _id (Admin only)
router.put("/:id", authMiddleware, adminMiddleware, upload.single("image"), updateProduct);

// DELETE product using numeric ID or MongoDB _id (Admin only)
router.delete("/:id", authMiddleware, adminMiddleware, deleteProduct);

// GET single product by numeric ID or MongoDB _id
router.get("/:id", getProductById);

module.exports = router;
