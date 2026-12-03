
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Plus,
  Music2,
  Image as ImageIcon,
} from "lucide-react";

import "../style/admincss/addProducts.css";

function AddProducts() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    brand: "",
    category: "",
    price: "",
    stock: "",
    description: "",
  });

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Clean up object URL when preview changes or unmounts
  useEffect(() => {
    if (!imagePreview) {
      return;
    }

    return () => {
      URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  // Handle text and select inputs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));
  };

  // Handle image selection
  const handleImageChange = (e) => {
    const file = e.target.files[0];

    setError("");
    setSuccess("");

    if (!file) {
      setSelectedImage(null);
      setImagePreview("");
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file");
      setSelectedImage(null);
      setImagePreview("");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB");
      setSelectedImage(null);
      setImagePreview("");
      e.target.value = "";
      return;
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Add product to MongoDB and upload image to Cloudinary
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedImage) {
      setError("Please select a product image");
      return;
    }

    try {
      setLoading(true);

      const token = localStorage.getItem("adminToken");

      // FormData sends product details and image together
      const formData = new FormData();

      formData.append("name", form.name);
      formData.append("brand", form.brand);
      formData.append("category", form.category);
      formData.append("price", form.price);
      formData.append("stock", form.stock);
      formData.append("description", form.description);
      formData.append("image", selectedImage);

      const response = await fetch(
        "http://localhost:5000/api/products",
        {
          method: "POST",
          headers: {
            ...(token && {
              Authorization: `Bearer ${token}`,
            }),
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to add product"
        );
      }

      setSuccess("Product added successfully!");

      setForm({
        name: "",
        brand: "",
        category: "",
        price: "",
        stock: "",
        description: "",
      });

      setSelectedImage(null);
      setImagePreview("");

      // Clear the file input
      e.target.reset();
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-add-product-page">

      {/* Page Header */}
      <div className="admin-add-product-header">

        <button
          type="button"
          className="admin-back-button"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <div className="admin-add-product-title">
          <Music2 size={30} />

          <div>
            <h1>Add New Product</h1>
            <p>
              Add a new guitar or accessory to your store
            </p>
          </div>
        </div>

      </div>

      {/* Add Product Form */}
      <form
        className="admin-add-product-form"
        onSubmit={handleSubmit}
      >

        <div className="admin-product-form-grid">

          {/* Product Name */}
          <div className="admin-product-form-group">
            <label>Product Name</label>

            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter product name"
              required
            />
          </div>

          {/* Brand */}
          <div className="admin-product-form-group">
            <label>Brand</label>

            <input
              type="text"
              name="brand"
              value={form.brand}
              onChange={handleChange}
              placeholder="Enter brand name"
              required
            />
          </div>

          {/* Category */}
          <div className="admin-product-form-group">
            <label>Category</label>

            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              required
            >
              <option value="">Select category</option>
              <option value="Acoustic">Acoustic Guitar</option>
              <option value="Electric">Electric Guitar</option>
              <option value="Bass">Bass Guitar</option>
              <option value="Accessories">Accessories</option>
            </select>
          </div>

          {/* Price */}
          <div className="admin-product-form-group">
            <label>Price (₹)</label>

            <input
              type="number"
              name="price"
              value={form.price}
              onChange={handleChange}
              placeholder="Enter product price"
              min="1"
              required
            />
          </div>

          {/* Stock */}
          <div className="admin-product-form-group">
            <label>Stock</label>

            <input
              type="number"
              name="stock"
              value={form.stock}
              onChange={handleChange}
              placeholder="Enter available quantity"
              min="0"
              required
            />
          </div>

        </div>

        {/* Product Image Upload */}
        <div className="admin-product-form-group">
          <label>Choose Product Image</label>

          <input
            type="file"
            name="image"
            accept="image/*"
            onChange={handleImageChange}
            required
          />

          <small>
            Select an image from your computer. Maximum size: 5 MB.
          </small>
        </div>

        {/* Image Preview */}
        <div className="admin-product-image-preview">

          <label>
            <ImageIcon size={17} />
            Image Preview
          </label>

          {imagePreview ? (
            <img
              src={imagePreview}
              alt="Product preview"
            />
          ) : (
            <div className="admin-no-image">
              Product image will appear here
            </div>
          )}

        </div>

        {/* Description */}
        <div className="admin-product-form-group">
          <label>Description</label>

          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Enter product description"
            rows="5"
            required
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="admin-product-error">
            {error}
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="admin-product-success">
            {success}
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          className="admin-add-product-submit"
          disabled={loading}
        >
          <Plus size={20} />

          {loading
            ? "Adding Product..."
            : "Add Product"}
        </button>

      </form>
    </div>
  );
}

export default AddProducts;
