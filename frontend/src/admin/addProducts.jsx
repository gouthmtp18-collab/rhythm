
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { parseJsonResponse } from "../context/apiHelper";
import { useToast } from "../context/toastContext";

import {
  ArrowLeft,
  Plus,
  Music2,
  Image as ImageIcon,
} from "lucide-react";

function AddProducts() {
  const navigate = useNavigate();
  const { showToast } = useToast();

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

      const data = await parseJsonResponse(response);

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminData");
        navigate("/admin-login", { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to add product"
        );
      }

      setSuccess("Product added successfully!");
      showToast({
        type: "success",
        title: "Product Added",
        message: `"${form.name}" added to catalog.`,
      });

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
      showToast({
        type: "error",
        title: "Add Product Failed",
        message: error.message || "Unable to add product",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-[40px] max-[700px]:p-[20px] bg-[#0d0d0f] text-[#fff]">

      {/* Page Header */}
      <div className="max-w-[1100px] mx-auto mb-[30px]">

        <button
          type="button"
          className="flex items-center gap-[8px] mb-[25px] bg-transparent border-none text-[#aaa] cursor-pointer text-[14px] hover:text-[#ff5145]"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <div className="flex items-center gap-[15px]">
          <Music2 size={30} className="text-[#ff5145]" />

          <div>
            <h1 className="m-0 mb-[8px] text-[30px] max-[700px]:text-[24px] font-bold">Add New Product</h1>
            <p className="m-0 text-[#999]">
              Add a new guitar or accessory to your store
            </p>
          </div>
        </div>

      </div>

      {/* Add Product Form */}
      <form
        className="max-w-[1100px] mx-auto p-[35px] max-[700px]:p-[20px] bg-[#1c1c20] border border-[#303035] rounded-[14px]"
        onSubmit={handleSubmit}
      >

        <div className="grid grid-cols-2 max-[700px]:grid-cols-1 gap-[25px] max-[700px]:gap-0">

          {/* Product Name */}
          <div className="flex flex-col gap-[10px] mb-[25px]">
            <label className="text-[#ddd] text-[14px] font-medium">Product Name</label>

            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter product name"
              required
              className="w-full box-border p-[14px] bg-[#111114] border border-[#38383e] rounded-[8px] text-[#fff] outline-none text-[14px] focus:border-[#ff5145]"
            />
          </div>

          {/* Brand */}
          <div className="flex flex-col gap-[10px] mb-[25px]">
            <label className="text-[#ddd] text-[14px] font-medium">Brand</label>

            <input
              type="text"
              name="brand"
              value={form.brand}
              onChange={handleChange}
              placeholder="Enter brand name"
              required
              className="w-full box-border p-[14px] bg-[#111114] border border-[#38383e] rounded-[8px] text-[#fff] outline-none text-[14px] focus:border-[#ff5145]"
            />
          </div>

          {/* Category */}
          <div className="flex flex-col gap-[10px] mb-[25px]">
            <label className="text-[#ddd] text-[14px] font-medium">Category</label>

            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              required
              className="w-full box-border p-[14px] bg-[#111114] border border-[#38383e] rounded-[8px] text-[#fff] outline-none text-[14px] focus:border-[#ff5145]"
            >
              <option value="">Select category</option>
              <option value="Acoustic">Acoustic Guitar</option>
              <option value="Electric">Electric Guitar</option>
              <option value="Bass">Bass Guitar</option>
              <option value="Accessories">Accessories</option>
            </select>
          </div>

          {/* Price */}
          <div className="flex flex-col gap-[10px] mb-[25px]">
            <label className="text-[#ddd] text-[14px] font-medium">Price (₹)</label>

            <input
              type="number"
              name="price"
              value={form.price}
              onChange={handleChange}
              placeholder="Enter product price"
              min="1"
              required
              className="w-full box-border p-[14px] bg-[#111114] border border-[#38383e] rounded-[8px] text-[#fff] outline-none text-[14px] focus:border-[#ff5145]"
            />
          </div>

          {/* Stock */}
          <div className="flex flex-col gap-[10px] mb-[25px]">
            <label className="text-[#ddd] text-[14px] font-medium">Stock</label>

            <input
              type="number"
              name="stock"
              value={form.stock}
              onChange={handleChange}
              placeholder="Enter available quantity"
              min="0"
              required
              className="w-full box-border p-[14px] bg-[#111114] border border-[#38383e] rounded-[8px] text-[#fff] outline-none text-[14px] focus:border-[#ff5145]"
            />
          </div>

        </div>

        {/* Product Image Upload */}
        <div className="flex flex-col gap-[10px] mb-[25px]">
          <label className="text-[#ddd] text-[14px] font-medium">Choose Product Image</label>

          <input
            type="file"
            name="image"
            accept="image/*"
            onChange={handleImageChange}
            required
            className="w-full box-border p-[14px] bg-[#111114] border border-[#38383e] rounded-[8px] text-[#fff] outline-none text-[14px] focus:border-[#ff5145]"
          />

          <small>
            Select an image from your computer. Maximum size: 5 MB.
          </small>
        </div>

        {/* Image Preview */}
        <div className="mb-[25px]">

          <label className="flex items-center gap-[8px] mb-[15px] text-[#ddd] text-[14px]">
            <ImageIcon size={17} />
            Image Preview
          </label>

          {imagePreview ? (
            <img
              src={imagePreview}
              alt="Product preview"
              className="w-[200px] h-[200px] p-[10px] object-contain bg-[#111114] rounded-[10px]"
            />
          ) : (
            <div className="flex items-center justify-center w-[220px] h-[200px] bg-[#111114] border border-dashed border-[#38383e] rounded-[10px] text-[#777] text-[13px] text-center">
              Product image will appear here
            </div>
          )}

        </div>

        {/* Description */}
        <div className="flex flex-col gap-[10px] mb-[25px]">
          <label className="text-[#ddd] text-[14px] font-medium">Description</label>

          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Enter product description"
            rows="5"
            required
            className="w-full box-border p-[14px] bg-[#111114] border border-[#38383e] rounded-[8px] text-[#fff] outline-none text-[14px] resize-y focus:border-[#ff5145]"
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-[20px] text-[#ff6b6b]">
            {error}
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="mb-[20px] text-[#58d68d]">
            {success}
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          className="flex items-center justify-center gap-[10px] w-full p-[15px] bg-[#ff5145] text-[#fff] border-none rounded-[8px] text-[15px] font-semibold cursor-pointer hover:bg-[#e94338] disabled:opacity-60 disabled:cursor-not-allowed"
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
