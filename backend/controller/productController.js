
const mongoose = require("mongoose");
const Product = require("../models/Product");
const cloudinary = require("../config/claudinary");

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
    if (!name || !String(name).trim() || !category || !String(category).trim() || price === undefined || price === "") {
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

    // Save product with retry on numeric ID collision
    let savedProduct = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const lastProduct = await Product.findOne({
        id: { $type: "number" },
      })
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
          image: uploadResult.secure_url,
        });

        savedProduct = await newProduct.save();
        break;
      } catch (saveError) {
        if (saveError.code !== 11000 || attempt === 2) {
          throw saveError;
        }
      }
    }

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
    const { product, valid } = await findProductByParamId(req.params.id);

    if (!valid) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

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

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({
          success: false,
          message: "Product name cannot be empty",
        });
      }
      product.name = String(name).trim();
    }
    if (brand !== undefined) product.brand = String(brand).trim();
    if (category !== undefined) {
      if (!String(category).trim()) {
        return res.status(400).json({
          success: false,
          message: "Category cannot be empty",
        });
      }
      product.category = String(category).trim();
    }
    if (description !== undefined) product.description = String(description).trim();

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


// Delete product using numeric ID or MongoDB _id
const deleteProduct = async (req, res) => {
  try {
    const { product, valid } = await findProductByParamId(req.params.id);

    if (!valid) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const deletedProduct = await Product.findByIdAndDelete(product._id);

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
