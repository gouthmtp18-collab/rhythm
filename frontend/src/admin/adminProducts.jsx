import React, { useCallback, useEffect, useState } from "react";
import { Package, RefreshCw, Pencil, Trash2, X } from "lucide-react";

import "../style/admincss/adminProducts.css";

const API_URL = "http://localhost:5000/api/products";

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingProduct, setEditingProduct] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [form, setForm] = useState({
    name: "",
    brand: "",
    category: "",
    price: "",
    stock: "",
    description: "",
  });
  const [selectedImage, setSelectedImage] = useState(null);

  const getToken = () => localStorage.getItem("adminToken");

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load products");
      }

      setProducts(Array.isArray(data.products) ? data.products : []);
    } catch (err) {
      console.error("Fetch admin products error:", err);
      setError(err.message || "Unable to fetch products");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const startEdit = (product) => {
    setEditingProduct(product);
    setForm({
      name: product.name || "",
      brand: product.brand || "",
      category: product.category || "",
      price: product.price ?? "",
      stock: product.stock ?? 0,
      description: product.description || "",
    });
    setSelectedImage(null);
    setError("");
    setSuccess("");
  };

  const cancelEdit = () => {
    setEditingProduct(null);
    setSelectedImage(null);
    setForm({
      name: "",
      brand: "",
      category: "",
      price: "",
      stock: "",
      description: "",
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];

    if (!file) {
      setSelectedImage(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file");
      setSelectedImage(null);
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB");
      setSelectedImage(null);
      e.target.value = "";
      return;
    }

    setSelectedImage(file);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    if (!editingProduct) return;

    const token = getToken();
    if (!token) {
      setError("Admin session expired. Please login again.");
      return;
    }

    const targetId = editingProduct.id ?? editingProduct._id;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const formData = new FormData();
      formData.append("name", form.name);
      formData.append("brand", form.brand);
      formData.append("category", form.category);
      formData.append("price", form.price);
      formData.append("stock", form.stock);
      formData.append("description", form.description);
      if (selectedImage) {
        formData.append("image", selectedImage);
      }

      const response = await fetch(`${API_URL}/${targetId}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to update product");
      }

      setSuccess("Product updated successfully!");
      cancelEdit();
      await fetchProducts();
    } catch (err) {
      console.error("Update product error:", err);
      setError(err.message || "Failed to update product");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );
    if (!confirmed) return;

    const token = getToken();
    if (!token) {
      setError("Admin session expired. Please login again.");
      return;
    }

    const targetId = product.id ?? product._id;

    try {
      setDeletingId(targetId);
      setError("");
      setSuccess("");

      const response = await fetch(`${API_URL}/${targetId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to delete product");
      }

      setSuccess("Product deleted successfully!");
      setProducts((prev) =>
        prev.filter((item) => (item.id ?? item._id) !== targetId)
      );
      if (editingProduct && (editingProduct.id ?? editingProduct._id) === targetId) {
        cancelEdit();
      }
    } catch (err) {
      console.error("Delete product error:", err);
      setError(err.message || "Failed to delete product");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="admin-products-page">
      <div className="admin-products-header">
        <div>
          <h1>Manage Products</h1>
          <p>View, edit, and remove instruments from your catalog</p>
        </div>

        <button
          type="button"
          className="admin-products-refresh"
          onClick={fetchProducts}
          disabled={loading}
        >
          <RefreshCw size={17} />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      <div className="admin-products-count">
        <Package size={28} />
        <div>
          <span>Total Products</span>
          <h2>{products.length}</h2>
        </div>
      </div>

      {error && <div className="admin-products-error">{error}</div>}
      {success && <div className="admin-products-success">{success}</div>}

      {editingProduct && (
        <form className="admin-edit-product-form" onSubmit={handleUpdate}>
          <div className="admin-edit-product-header">
            <div>
              <h2>Edit Product</h2>
              <p>Update details for {editingProduct.name}</p>
            </div>

            <button
              type="button"
              className="admin-edit-close"
              onClick={cancelEdit}
              disabled={saving}
              aria-label="Close edit form"
            >
              <X size={18} />
            </button>
          </div>

          <div className="admin-edit-product-grid">
            <label>
              Product Name
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Brand
              <input
                type="text"
                name="brand"
                value={form.brand}
                onChange={handleChange}
              />
            </label>

            <label>
              Category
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
            </label>

            <label>
              Price (₹)
              <input
                type="number"
                name="price"
                min="0"
                value={form.price}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Stock
              <input
                type="number"
                name="stock"
                min="0"
                value={form.stock}
                onChange={handleChange}
                required
              />
            </label>
          </div>

          <label className="admin-edit-description">
            Description
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
            />
          </label>

          <label className="admin-edit-image">
            Replace Image (optional)
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
            />
          </label>

          {selectedImage && (
            <p className="admin-edit-selected-image">
              Selected: {selectedImage.name}
            </p>
          )}

          <div className="admin-edit-actions">
            <button
              type="submit"
              className="admin-edit-save-button"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>

            <button
              type="button"
              className="admin-edit-cancel-button"
              onClick={cancelEdit}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="admin-products-table-wrapper">
        {loading ? (
          <p className="admin-products-message">Loading products...</p>
        ) : products.length === 0 ? (
          <p className="admin-products-message">No products found.</p>
        ) : (
          <table className="admin-products-table">
            <thead>
              <tr>
                <th>Image</th>
                <th>ID</th>
                <th>Name</th>
                <th>Brand</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const rowKey = product._id || product.id;
                const actionId = product.id ?? product._id;

                return (
                  <tr key={rowKey}>
                    <td>
                      <img
                        src={product.image}
                        alt={product.name}
                        className="admin-product-table-image"
                      />
                    </td>
                    <td>{product.id ?? "—"}</td>
                    <td>{product.name}</td>
                    <td>{product.brand || "—"}</td>
                    <td>{product.category}</td>
                    <td>₹{Number(product.price || 0).toLocaleString("en-IN")}</td>
                    <td>{product.stock ?? 0}</td>
                    <td>
                      <div className="admin-product-actions">
                        <button
                          type="button"
                          className="admin-product-edit-button"
                          onClick={() => startEdit(product)}
                          disabled={saving || deletingId === actionId}
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          type="button"
                          className="admin-product-delete-button"
                          onClick={() => handleDelete(product)}
                          disabled={deletingId === actionId}
                        >
                          <Trash2 size={15} />
                          {deletingId === actionId ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default AdminProducts;
