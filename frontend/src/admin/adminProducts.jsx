
import React, {
  useState,
  useEffect,
  useCallback,
} from "react";

import {
  Trash2,
  RefreshCw,
  Package,
  Pencil,
  X,
} from "lucide-react";

import "../style/admincss/adminProducts.css";

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [deletingId, setDeletingId] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [updating, setUpdating] = useState(false);

  const [editForm, setEditForm] = useState({
    name: "",
    brand: "",
    category: "",
    price: "",
    stock: "",
    description: "",
  });

  const [editImage, setEditImage] = useState(null);

  // Fetch products from backend
  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "http://localhost:5000/api/products"
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to fetch products"
        );
      }

      setProducts(data.products);
    } catch (error) {
      console.error("Fetch products error:", error);

      setError(
        error.message || "Unable to load products"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Delete product
  const handleDelete = async (product) => {
    if (product.id === undefined || product.id === null) {
      setError("This product does not have a numeric ID.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(product.id);
      setError("");
      setMessage("");

      const token = localStorage.getItem("adminToken");

      const response = await fetch(
        `http://localhost:5000/api/products/${product.id}`,
        {
          method: "DELETE",
          headers: {
            ...(token && {
              Authorization: `Bearer ${token}`,
            }),
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to delete product"
        );
      }

      setProducts((previousProducts) =>
        previousProducts.filter(
          (item) => item.id !== product.id
        )
      );

      setMessage(
        `${product.name} deleted successfully.`
      );
    } catch (error) {
      console.error("Delete product error:", error);

      setError(
        error.message || "Unable to delete product"
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Open edit form
  const startEdit = (product) => {
    setEditingProduct(product);

    setEditForm({
      name: product.name || "",
      brand: product.brand || "",
      category: product.category || "",
      price: product.price ?? "",
      stock: product.stock ?? 0,
      description: product.description || "",
    });

    setEditImage(null);
    setError("");
    setMessage("");
  };

  // Close edit form
  const cancelEdit = () => {
    setEditingProduct(null);
    setEditImage(null);
  };

  // Handle edit form inputs
  const handleEditChange = (e) => {
    const { name, value } = e.target;

    setEditForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));
  };

  // Update product
  const handleUpdate = async (e) => {
    e.preventDefault();

    if (!editingProduct) return;

    try {
      setUpdating(true);
      setError("");
      setMessage("");

      const formData = new FormData();

      formData.append("name", editForm.name);
      formData.append("brand", editForm.brand);
      formData.append("category", editForm.category);
      formData.append("price", editForm.price);
      formData.append("stock", editForm.stock);
      formData.append(
        "description",
        editForm.description
      );

      if (editImage) {
        formData.append("image", editImage);
      }

      const token = localStorage.getItem("adminToken");

      const response = await fetch(
        `http://localhost:5000/api/products/${editingProduct.id}`,
        {
          method: "PUT",
          headers: {
            ...(token && {
              Authorization: `Bearer ${token}`,
            }),
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to update product"
        );
      }

      setProducts((previousProducts) =>
        previousProducts.map((product) =>
          product.id === editingProduct.id
            ? data.product
            : product
        )
      );

      setEditingProduct(null);
      setEditImage(null);

      setMessage("Product updated successfully!");
    } catch (error) {
      console.error("Update product error:", error);

      setError(
        error.message || "Unable to update product"
      );
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="admin-products-page">

      {/* Page Header */}
      <div className="admin-products-header">
        <div>
          <h1>Manage Products</h1>
          <p>View and manage your store products</p>
        </div>

        <button
          className="admin-products-refresh"
          onClick={fetchProducts}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* Total Product Count */}
      <div className="admin-products-count">
        <Package size={22} />

        <div>
          <span>Total Products</span>
          <h2>{products.length}</h2>
        </div>
      </div>

      {/* Edit Product Form */}
      {editingProduct && (
        <form
          className="admin-edit-product-form"
          onSubmit={handleUpdate}
        >
          <div className="admin-edit-product-header">
            <div>
              <h2>Edit Product</h2>
              <p>
                Product ID: {editingProduct.id}
              </p>
            </div>

            <button
              type="button"
              className="admin-edit-close"
              onClick={cancelEdit}
              disabled={updating}
            >
              <X size={20} />
            </button>
          </div>

          <div className="admin-edit-product-grid">

            <label>
              Product Name
              <input
                type="text"
                name="name"
                value={editForm.name}
                onChange={handleEditChange}
                required
              />
            </label>

            <label>
              Brand
              <input
                type="text"
                name="brand"
                value={editForm.brand}
                onChange={handleEditChange}
              />
            </label>

            <label>
              Category
              <select
                name="category"
                value={editForm.category}
                onChange={handleEditChange}
                required
              >
                <option value="Acoustic">
                  Acoustic
                </option>

                <option value="Electric">
                  Electric
                </option>

                <option value="Bass">
                  Bass
                </option>

                <option value="Accessories">
                  Accessories
                </option>
              </select>
            </label>

            <label>
              Price (₹)
              <input
                type="number"
                name="price"
                value={editForm.price}
                onChange={handleEditChange}
                min="0"
                required
              />
            </label>

            <label>
              Stock
              <input
                type="number"
                name="stock"
                value={editForm.stock}
                onChange={handleEditChange}
                min="0"
                required
              />
            </label>
          </div>

          <label className="admin-edit-description">
            Description
            <textarea
              name="description"
              value={editForm.description}
              onChange={handleEditChange}
              rows="4"
            />
          </label>

          <label className="admin-edit-image">
            Change Product Image (optional)
            <input
              type="file"
              accept="image/*"
              onChange={(e) =>
                setEditImage(
                  e.target.files[0] || null
                )
              }
            />
          </label>

          {editImage && (
            <p className="admin-edit-selected-image">
              Selected image: {editImage.name}
            </p>
          )}

          <div className="admin-edit-actions">
            <button
              type="submit"
              className="admin-edit-save-button"
              disabled={updating}
            >
              {updating
                ? "Saving..."
                : "Save Changes"}
            </button>

            <button
              type="button"
              className="admin-edit-cancel-button"
              onClick={cancelEdit}
              disabled={updating}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Loading */}
      {loading && (
        <p className="admin-products-message">
          Loading products...
        </p>
      )}

      {/* Error */}
      {error && (
        <p className="admin-products-error">
          {error}
        </p>
      )}

      {/* Success */}
      {message && (
        <p className="admin-products-success">
          {message}
        </p>
      )}

      {/* No Products */}
      {!loading &&
        !error &&
        products.length === 0 && (
          <p className="admin-products-message">
            No products found.
          </p>
        )}

      {/* Products Table */}
      {!loading && products.length > 0 && (
        <div className="admin-products-table-wrapper">
          <table className="admin-products-table">

            <thead>
              <tr>
                <th>ID</th>
                <th>Image</th>
                <th>Product</th>
                <th>Brand</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {products.map((product) => (
                <tr key={product._id}>

                  <td>
                    {product.id ?? "No ID"}
                  </td>

                  <td>
                    <img
                      className="admin-product-table-image"
                      src={product.image}
                      alt={product.name}
                    />
                  </td>

                  <td>{product.name}</td>

                  <td>
                    {product.brand || "-"}
                  </td>

                  <td>
                    ₹
                    {Number(
                      product.price
                    ).toLocaleString("en-IN")}
                  </td>

                  <td>{product.stock}</td>

                  <td>
                    <div className="admin-product-actions">

                      <button
                        className="admin-product-edit-button"
                        onClick={() =>
                          startEdit(product)
                        }
                        disabled={
                          updating ||
                          deletingId === product.id
                        }
                      >
                        <Pencil size={16} />
                        Edit
                      </button>

                      <button
                        className="admin-product-delete-button"
                        onClick={() =>
                          handleDelete(product)
                        }
                        disabled={
                          deletingId === product.id
                        }
                      >
                        <Trash2 size={16} />

                        {deletingId === product.id
                          ? "Deleting..."
                          : "Delete"}
                      </button>

                    </div>
                  </td>

                </tr>
              ))}
            </tbody>

          </table>
        </div>
      )}
    </div>
  );
}

export default AdminProducts;
