
const Product = require("../models/Product");
const cloudinary = require("../config/claudinary");

// Create a new product and upload its image to Cloudinary
const createProduct = async (req, res) => {
  try {
    const {
      name,
      brand,
      category,
      price,
      stock,
      description,
    } = req.body;

    // Check required fields
    if (!name || !category || price === undefined || price === "") {
      return res.status(400).json({
        success: false,
        message: "Name, category, and price are required",
      });
    }

    // Check image
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a product image",
      });
    }

    // Convert price and stock into numbers
    const productPrice = Number(price);
    const productStock =
      stock === undefined || stock === "" ? 0 : Number(stock);

    if (
      !Number.isFinite(productPrice) ||
      productPrice < 0 ||
      !Number.isFinite(productStock) ||
      productStock < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Price and stock must be valid numbers",
      });
    }

    // Upload image to Cloudinary
    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "rhythm/products",
          resource_type: "image",
        },
        (error, result) => {
          if (error) {
            return reject(error);
          }

          resolve(result);
        }
      );

      stream.end(req.file.buffer);
    });

    // Generate the next numeric product ID
    const lastProduct = await Product.findOne({
      id: { $type: "number" },
    })
      .sort({ id: -1 })
      .select("id");

    const totalProducts = await Product.countDocuments();

    const newId =
      Math.max(lastProduct ? lastProduct.id : 0, totalProducts) + 1;

    // Save product in MongoDB
    const newProduct = new Product({
      id: newId,
      name,
      brand,
      category,
      price: productPrice,
      stock: productStock,
      description,
      image: uploadResult.secure_url,
    });

    const savedProduct = await newProduct.save();

    return res.status(201).json({
      success: true,
      message: "Product added successfully",
      product: savedProduct,
    });
  } catch (error) {
    console.error("Create product error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to add product",
    });
  }
};

const updateProduct = async (req, res) => {
  try {
    const productId = Number(req.params.id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findOne({ id: productId });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const {
      name,
      brand,
      category,
      price,
      stock,
      description,
    } = req.body;

    if (name !== undefined) product.name = name;
    if (brand !== undefined) product.brand = brand;
    if (category !== undefined) product.category = category;
    if (description !== undefined) product.description = description;

    if (price !== undefined && price !== "") {
      const productPrice = Number(price);

      if (!Number.isFinite(productPrice) || productPrice < 0) {
        return res.status(400).json({
          success: false,
          message: "Price must be a valid number",
        });
      }

      product.price = productPrice;
    }

    if (stock !== undefined && stock !== "") {
      const productStock = Number(stock);

      if (!Number.isFinite(productStock) || productStock < 0) {
        return res.status(400).json({
          success: false,
          message: "Stock must be a valid number",
        });
      }

      product.stock = productStock;
    }

    // Upload a new image only if one was selected
    if (req.file) {
      const uploadResult = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "rhythm/products",
            resource_type: "image",
          },
          (error, result) => {
            if (error) return reject(error);
            resolve(result);
          }
        );

        stream.end(req.file.buffer);
      });

      product.image = uploadResult.secure_url;
    }

    const updatedProduct = await product.save();

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product: updatedProduct,
    });
  } catch (error) {
    console.error("Update product error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update product",
    });
  }
};


// Delete product using numeric ID
const deleteProduct = async (req, res) => {
  try {
    const productId = Number(req.params.id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const deletedProduct = await Product.findOneAndDelete({
      id: productId,
    });

    if (!deletedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      product: deletedProduct,
    });
  } catch (error) {
    console.error("Delete product error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete product",
    });
  }
};

module.exports = {
  createProduct,
  deleteProduct,
  updateProduct,
};
