import React, { useCallback, useEffect, useState } from "react";
import { Package, RefreshCw, Pencil, Trash2, X } from "lucide-react";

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
    <div className="min-h-screen w-full bg-[#0d0d0f] p-4 sm:p-6 lg:p-8 text-[#f5f5f5]">
      <div className="mb-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[30px] font-bold text-white">
            Manage Products
          </h1>
          <p className="mt-1.5 text-sm text-[#a5a5a5]">
            View, edit, and remove instruments from your catalog
          </p>
        </div>

        <button
          type="button"
          onClick={fetchProducts}
          disabled={loading}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-[#38383d] bg-[#222226] px-4 py-2.5 text-sm text-white transition hover:border-[#ff5145] hover:bg-[#303035] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          <RefreshCw size={17} />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      <div className="mb-7 flex w-full sm:w-fit min-w-[180px] items-center gap-4 rounded-xl border border-[#29292e] bg-[#1c1c20] p-5">
        <Package size={28} className="text-zinc-100 shrink-0" />
        <div>
          <span className="block text-[13px] text-[#a5a5a5]">
            Total Products
          </span>
          <h2 className="mt-1 text-[27px] font-bold text-white leading-none">
            {products.length}
          </h2>
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3.5 text-sm text-[#ff7777]">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3.5 text-sm text-[#65d99b]">
          {success}
        </div>
      )}

      {editingProduct && (
        <form
          onSubmit={handleUpdate}
          className="mb-7 w-full rounded-xl border border-[#35353b] bg-[#1c1c20] p-5 sm:p-6"
        >
          <div className="mb-6 flex items-center justify-between gap-4 border-b border-[#35353b] pb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                Edit Product
              </h2>
              <p className="mt-1 text-sm text-[#a5a5a5]">
                Update details for {editingProduct.name}
              </p>
            </div>

            <button
              type="button"
              onClick={cancelEdit}
              disabled={saving}
              aria-label="Close edit form"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#414147] bg-[#29292e] text-white transition hover:border-[#c83232] hover:bg-[#c83232] disabled:opacity-50 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mb-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <label className="flex flex-col gap-2 text-sm font-semibold text-zinc-200">
              Product Name
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-[#39393f] bg-[#111114] px-3.5 py-3 text-sm font-normal text-white outline-none focus:border-[#ff5145]"
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-semibold text-zinc-200">
              Brand
              <input
                type="text"
                name="brand"
                value={form.brand}
                onChange={handleChange}
                className="w-full rounded-lg border border-[#39393f] bg-[#111114] px-3.5 py-3 text-sm font-normal text-white outline-none focus:border-[#ff5145]"
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-semibold text-zinc-200">
              Category
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-[#39393f] bg-[#111114] px-3.5 py-3 text-sm font-normal text-white outline-none focus:border-[#ff5145] cursor-pointer"
              >
                <option value="">Select category</option>
                <option value="Acoustic">Acoustic Guitar</option>
                <option value="Electric">Electric Guitar</option>
                <option value="Bass">Bass Guitar</option>
                <option value="Accessories">Accessories</option>
              </select>
            </label>

            <label className="flex flex-col gap-2 text-sm font-semibold text-zinc-200">
              Price (₹)
              <input
                type="number"
                name="price"
                min="0"
                value={form.price}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-[#39393f] bg-[#111114] px-3.5 py-3 text-sm font-normal text-white outline-none focus:border-[#ff5145]"
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-semibold text-zinc-200">
              Stock
              <input
                type="number"
                name="stock"
                min="0"
                value={form.stock}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-[#39393f] bg-[#111114] px-3.5 py-3 text-sm font-normal text-white outline-none focus:border-[#ff5145]"
              />
            </label>
          </div>

          <label className="mb-5 flex flex-col gap-2 text-sm font-semibold text-zinc-200">
            Description
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              className="min-h-[110px] w-full resize-y rounded-lg border border-[#39393f] bg-[#111114] px-3.5 py-3 text-sm font-normal leading-relaxed text-white outline-none focus:border-[#ff5145]"
            />
          </label>

          <label className="mb-3 flex flex-col gap-2 text-sm font-semibold text-zinc-200">
            Replace Image (optional)
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="w-full rounded-lg border border-dashed border-[#48484f] bg-[#111114] p-3 text-sm font-normal text-zinc-300 cursor-pointer file:mr-3 file:rounded-md file:border-none file:bg-[#303035] file:px-3 file:py-2 file:text-white file:cursor-pointer hover:file:bg-[#414147]"
            />
          </label>

          {selectedImage && (
            <p className="mt-2 mb-5 text-xs text-[#ff8b82] break-words">
              Selected: {selectedImage.name}
            </p>
          )}

          <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center rounded-lg bg-[#ff5145] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#e94338] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>

            <button
              type="button"
              onClick={cancelEdit}
              disabled={saving}
              className="inline-flex items-center justify-center rounded-lg border border-[#414147] bg-[#29292e] px-5 py-3 text-sm text-white transition hover:bg-[#38383e] disabled:opacity-60 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="w-full overflow-x-auto rounded-xl border border-[#29292e] bg-[#1c1c20]">
        {loading ? (
          <p className="p-5 text-center text-sm text-[#bdbdc3]">
            Loading products...
          </p>
        ) : products.length === 0 ? (
          <p className="p-5 text-center text-sm text-[#bdbdc3]">
            No products found.
          </p>
        ) : (
          <table className="w-full min-w-[850px] border-collapse text-left text-sm text-white">
            <thead className="bg-[#252529]">
              <tr>
                <th className="border-b border-[#35353b] px-3.5 py-4 text-[13px] font-semibold text-[#bdbdc3]">
                  Image
                </th>
                <th className="border-b border-[#35353b] px-3.5 py-4 text-[13px] font-semibold text-[#bdbdc3]">
                  ID
                </th>
                <th className="border-b border-[#35353b] px-3.5 py-4 text-[13px] font-semibold text-[#bdbdc3]">
                  Name
                </th>
                <th className="border-b border-[#35353b] px-3.5 py-4 text-[13px] font-semibold text-[#bdbdc3]">
                  Brand
                </th>
                <th className="border-b border-[#35353b] px-3.5 py-4 text-[13px] font-semibold text-[#bdbdc3]">
                  Category
                </th>
                <th className="border-b border-[#35353b] px-3.5 py-4 text-[13px] font-semibold text-[#bdbdc3]">
                  Price
                </th>
                <th className="border-b border-[#35353b] px-3.5 py-4 text-[13px] font-semibold text-[#bdbdc3]">
                  Stock
                </th>
                <th className="border-b border-[#35353b] px-3.5 py-4 text-[13px] font-semibold text-[#bdbdc3]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const rowKey = product._id || product.id;
                const actionId = product.id ?? product._id;

                return (
                  <tr
                    key={rowKey}
                    className="border-b border-[#35353b] last:border-b-0 transition hover:bg-[#242428]"
                  >
                    <td className="px-3.5 py-3.5 align-middle">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="block h-14 w-14 rounded-lg bg-white p-1 object-contain"
                      />
                    </td>
                    <td className="px-3.5 py-3.5 align-middle">
                      {product.id ?? "—"}
                    </td>
                    <td className="px-3.5 py-3.5 align-middle font-medium">
                      {product.name}
                    </td>
                    <td className="px-3.5 py-3.5 align-middle text-zinc-300">
                      {product.brand || "—"}
                    </td>
                    <td className="px-3.5 py-3.5 align-middle text-zinc-300">
                      {product.category}
                    </td>
                    <td className="px-3.5 py-3.5 align-middle font-semibold">
                      ₹{Number(product.price || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-3.5 py-3.5 align-middle">
                      {product.stock ?? 0}
                    </td>
                    <td className="px-3.5 py-3.5 align-middle">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => startEdit(product)}
                          disabled={saving || deletingId === actionId}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#48484f] bg-[#34343a] px-3 py-2 text-[13px] text-white transition hover:border-[#777780] hover:bg-[#4a4a52] disabled:opacity-50 cursor-pointer"
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          disabled={deletingId === actionId}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#c83232] bg-[#c83232] px-3 py-2 text-[13px] text-white transition hover:border-[#e23d3d] hover:bg-[#e23d3d] disabled:opacity-50 cursor-pointer"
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
