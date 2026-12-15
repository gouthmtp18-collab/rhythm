import mongoose from "mongoose";
import Product from "../models/Product.js";
import { uploadImageBuffer } from "./uploadService.js";
import { ServiceError } from "./serviceError.js";

const escapeRegex = (value) =>
  String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const findProductByParamId = async (paramId) => {
  if (mongoose.Types.ObjectId.isValid(paramId)) {
    const byObjectId = await Product.findById(paramId);
    if (byObjectId) return { product: byObjectId, valid: true };
  }

  const numericId = Number(paramId);
  if (Number.isInteger(numericId) && numericId > 0) {
    const byNumericId = await Product.findOne({ id: numericId });
    return { product: byNumericId, valid: true };
  }

  return {
    product: null,
    valid: mongoose.Types.ObjectId.isValid(paramId),
  };
};

/**
 * Lists catalog products with optional case-insensitive search across name, brand, or category.
 */
const listProducts = async (rawSearch = "") => {
  const trimmed = typeof rawSearch === "string" ? rawSearch.trim() : "";
  const filter = trimmed
    ? {
        $or: [
          { name: { $regex: escapeRegex(trimmed), $options: "i" } },
          { brand: { $regex: escapeRegex(trimmed), $options: "i" } },
          { category: { $regex: escapeRegex(trimmed), $options: "i" } },
        ],
      }
    : {};

  return Product.find(filter);
};

/**
 * Resolves a single product by numeric catalog ID or MongoDB ObjectId.
 */
const getProductByParamId = async (paramId) => {
  const { product, valid } = await findProductByParamId(paramId);
  if (!valid) {
    throw new ServiceError(400, "Invalid product ID");
  }
  if (!product) {
    throw new ServiceError(404, "Product not found");
  }
  return product;
};

/**
 * Validates fields, uploads the product image to AWS S3, and persists a new product.
 */
const createProduct = async ({ name, brand, category, price, stock, description }, file) => {
  if (
    !name ||
    !String(name).trim() ||
    !category ||
    !String(category).trim() ||
    price === undefined ||
    price === ""
  ) {
    throw new ServiceError(400, "Name, category, and price are required");
  }

  if (!file) {
    throw new ServiceError(400, "Please select a product image");
  }

  const productPrice = Number(price);
  const productStock = stock === undefined || stock === "" ? 0 : Number(stock);

  if (
    !Number.isFinite(productPrice) ||
    productPrice < 0 ||
    !Number.isFinite(productStock) ||
    productStock < 0
  ) {
    throw new ServiceError(400, "Price and stock must be valid numbers");
  }

  const imageUrl = await uploadImageBuffer(file.buffer, "rhythm/products", {
    mimetype: file.mimetype,
    originalname: file.originalname,
  });

  for (let attempt = 0; attempt < 3; attempt++) {
    const lastProduct = await Product.findOne({ id: { $type: "number" } })
      .sort({ id: -1 })
      .select("id");

    const totalProducts = await Product.countDocuments();
    const newId =
      Math.max(lastProduct ? lastProduct.id : 0, totalProducts) + 1 + attempt;

    try {
      const newProduct = new Product({
        id: newId,
        name: String(name).trim(),
        brand: brand !== undefined ? String(brand).trim() : "",
        category: String(category).trim(),
        price: productPrice,
        stock: productStock,
        description: description !== undefined ? String(description).trim() : "",
        image: imageUrl,
      });

      return await newProduct.save();
    } catch (saveError) {
      if (saveError.code !== 11000 || attempt === 2) {
        throw saveError;
      }
    }
  }
};

/**
 * Updates product fields and optionally replaces its S3 image.
 */
const updateProduct = async (
  paramId,
  { name, brand, category, price, stock, description },
  file
) => {
  const product = await getProductByParamId(paramId);

  if (name !== undefined) {
    if (!String(name).trim()) {
      throw new ServiceError(400, "Product name cannot be empty");
    }
    product.name = String(name).trim();
  }
  if (brand !== undefined) product.brand = String(brand).trim();
  if (category !== undefined) {
    if (!String(category).trim()) {
      throw new ServiceError(400, "Category cannot be empty");
    }
    product.category = String(category).trim();
  }
  if (description !== undefined) product.description = String(description).trim();

  if (price !== undefined && price !== "") {
    const productPrice = Number(price);
    if (!Number.isFinite(productPrice) || productPrice < 0) {
      throw new ServiceError(400, "Price must be a valid number");
    }
    product.price = productPrice;
  }

  if (stock !== undefined && stock !== "") {
    const productStock = Number(stock);
    if (!Number.isFinite(productStock) || productStock < 0) {
      throw new ServiceError(400, "Stock must be a valid number");
    }
    product.stock = productStock;
  }

  if (file) {
    product.image = await uploadImageBuffer(file.buffer, "rhythm/products", {
      mimetype: file.mimetype,
      originalname: file.originalname,
    });
  }

  return product.save();
};

/**
 * Deletes a product using numeric catalog ID or MongoDB ObjectId.
 */
const deleteProduct = async (paramId) => {
  const product = await getProductByParamId(paramId);
  return Product.findByIdAndDelete(product._id);
};

export {
  listProducts,
  getProductByParamId,
  createProduct,
  updateProduct,
  deleteProduct,
};
export default {
  listProducts,
  getProductByParamId,
  createProduct,
  updateProduct,
  deleteProduct,
};
