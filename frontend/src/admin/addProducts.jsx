
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Plus,
  Music2,
  Image as ImageIcon,
} from "lucide-react";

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
    <div className="min-h-screen bg-[#0d0d0f] p-5 sm:p-10 text-white">
      {/* Page Header */}
      <div className="mx-auto mb-7 max-w-[1100px]">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-6 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-[#ff5145] cursor-pointer"
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <div className="flex items-center gap-4">
          <Music2 size={30} className="shrink-0 text-[#ff5145]" />

          <div>
            <h1 className="text-2xl sm:text-[30px] font-bold text-white">
              Add New Product
            </h1>
            <p className="mt-1.5 text-sm text-zinc-400">
              Add a new guitar or accessory to your store
            </p>
          </div>
        </div>
      </div>

      {/* Add Product Form */}
      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-[1100px] rounded-[14px] border border-[#303035] bg-[#1c1c20] p-5 sm:p-9"
      >
        <div className="grid grid-cols-1 gap-x-6 gap-y-6 md:grid-cols-2 mb-6">
          {/* Product Name */}
          <div className="flex flex-col gap-2.5">
            <label className="text-sm font-medium text-zinc-200">
              Product Name
            </label>

            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter product name"
              required
              className="w-full rounded-lg border border-[#38383e] bg-[#111114] p-3.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff5145]"
            />
          </div>

          {/* Brand */}
          <div className="flex flex-col gap-2.5">
            <label className="text-sm font-medium text-zinc-200">
              Brand
            </label>

            <input
              type="text"
              name="brand"
              value={form.brand}
              onChange={handleChange}
              placeholder="Enter brand name"
              required
              className="w-full rounded-lg border border-[#38383e] bg-[#111114] p-3.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff5145]"
            />
          </div>

          {/* Category */}
          <div className="flex flex-col gap-2.5">
            <label className="text-sm font-medium text-zinc-200">
              Category
            </label>

            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-[#38383e] bg-[#111114] p-3.5 text-sm text-white outline-none focus:border-[#ff5145] cursor-pointer"
            >
              <option value="">Select category</option>
              <option value="Acoustic">Acoustic Guitar</option>
              <option value="Electric">Electric Guitar</option>
              <option value="Bass">Bass Guitar</option>
              <option value="Accessories">Accessories</option>
            </select>
          </div>

          {/* Price */}
          <div className="flex flex-col gap-2.5">
            <label className="text-sm font-medium text-zinc-200">
              Price (₹)
            </label>

            <input
              type="number"
              name="price"
              value={form.price}
              onChange={handleChange}
              placeholder="Enter product price"
              min="1"
              required
              className="w-full rounded-lg border border-[#38383e] bg-[#111114] p-3.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff5145]"
            />
          </div>

          {/* Stock */}
          <div className="flex flex-col gap-2.5">
            <label className="text-sm font-medium text-zinc-200">
              Stock
            </label>

            <input
              type="number"
              name="stock"
              value={form.stock}
              onChange={handleChange}
              placeholder="Enter available quantity"
              min="0"
              required
              className="w-full rounded-lg border border-[#38383e] bg-[#111114] p-3.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff5145]"
            />
          </div>
        </div>

        {/* Product Image Upload */}
        <div className="mb-6 flex flex-col gap-2.5">
          <label className="text-sm font-medium text-zinc-200">
            Choose Product Image
          </label>

          <input
            type="file"
            name="image"
            accept="image/*"
            onChange={handleImageChange}
            required
            className="w-full rounded-lg border border-[#38383e] bg-[#111114] p-3 text-sm text-zinc-300 cursor-pointer file:mr-3 file:rounded-md file:border-none file:bg-[#2a2a30] file:px-3 file:py-1.5 file:text-white"
          />

          <small className="text-xs text-zinc-400">
            Select an image from your computer. Maximum size: 5 MB.
          </small>
        </div>

        {/* Image Preview */}
        <div className="mb-6">
          <label className="mb-3.5 flex items-center gap-2 text-sm text-zinc-200">
            <ImageIcon size={17} />
            Image Preview
          </label>

          {imagePreview ? (
            <img
              src={imagePreview}
              alt="Product preview"
              className="h-[200px] w-[200px] rounded-[10px] border border-[#38383e] bg-[#111114] object-contain p-2.5"
            />
          ) : (
            <div className="flex h-[200px] w-[220px] items-center justify-center rounded-[10px] border border-dashed border-[#38383e] bg-[#111114] text-center text-[13px] text-zinc-500">
              Product image will appear here
            </div>
          )}
        </div>

        {/* Description */}
        <div className="mb-6 flex flex-col gap-2.5">
          <label className="text-sm font-medium text-zinc-200">
            Description
          </label>

          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Enter product description"
            rows="5"
            required
            className="w-full resize-y rounded-lg border border-[#38383e] bg-[#111114] p-3.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff5145]"
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-[#ff6b6b]">
            {error}
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="mb-5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-[#58d68d]">
            {success}
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#ff5145] p-4 text-[15px] font-semibold text-white transition hover:bg-[#e94338] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          <Plus size={20} />

          {loading ? "Adding Product..." : "Add Product"}
        </button>
      </form>
    </div>
  );
}

export default AddProducts;
