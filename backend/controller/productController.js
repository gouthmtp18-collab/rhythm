const productService = require("../services/productService");
const { handleControllerError } = require("../services/serviceError");

// Get all products or search products
const getAllProducts = async (req, res) => {
  try {
    const products = await productService.listProducts(req.query.search);
    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch products",
      "Product search error"
    );
  }
};

// Get single product by numeric ID or MongoDB _id
const getProductById = async (req, res) => {
  try {
    const product = await productService.getProductByParamId(req.params.id);
    return res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch product",
      "Fetch single product error"
    );
  }
};

// Create a new product and upload its image to Cloudinary
const createProduct = async (req, res) => {
  try {
    const savedProduct = await productService.createProduct(
      req.body || {},
      req.file
    );
    return res.status(201).json({
      success: true,
      message: "Product added successfully",
      product: savedProduct,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to add product",
      "Create product error"
    );
  }
};

const updateProduct = async (req, res) => {
  try {
    const updatedProduct = await productService.updateProduct(
      req.params.id,
      req.body || {},
      req.file
    );
    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product: updatedProduct,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to update product",
      "Update product error"
    );
  }
};

// Delete product using numeric ID or MongoDB _id
const deleteProduct = async (req, res) => {
  try {
    const deletedProduct = await productService.deleteProduct(req.params.id);
    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      product: deletedProduct,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to delete product",
      "Delete product error"
    );
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  deleteProduct,
  updateProduct,
};
