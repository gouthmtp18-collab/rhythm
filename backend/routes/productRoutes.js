import express from "express";

import upload from "../middleware/imageMiddleware.js";
import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";
import validateRequest from "../middleware/validateMiddleware.js";
import {
  createProductBodySchema,
  updateProductBodySchema,
} from "../validators/productValidator.js";

import {
  getAllProducts,
  getProductById,
  createProduct,
  deleteProduct,
  updateProduct,
} from "../controller/productController.js";

const router = express.Router();

// GET all products or search products
router.get("/", getAllProducts);

// POST - Add a new product with an image (Admin only)
router.post(
  "/",
  authMiddleware,
  adminMiddleware,
  upload.single("image"),
  validateRequest({ body: createProductBodySchema }),
  createProduct
);

// UPDATE product using numeric ID or MongoDB _id (Admin only)
router.put(
  "/:id",
  authMiddleware,
  adminMiddleware,
  upload.single("image"),
  validateRequest({ body: updateProductBodySchema }),
  updateProduct
);

// DELETE product using numeric ID or MongoDB _id (Admin only)
router.delete("/:id", authMiddleware, adminMiddleware, deleteProduct);

// GET single product by numeric ID or MongoDB _id
router.get("/:id", getProductById);

export default router;
