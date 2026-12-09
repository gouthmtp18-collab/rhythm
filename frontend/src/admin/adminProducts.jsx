import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Package, RefreshCw, Pencil, Trash2, X } from "lucide-react";
import { parseJsonResponse } from "../context/apiHelper";
import { useModal } from "../context/modalContext";
import { useToast } from "../context/toastContext";

const API_URL = "http://localhost:5000/api/products";

function AdminProducts() {
  const navigate = useNavigate();
  const { showConfirm } = useModal();
  const { showToast } = useToast();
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
      const data = await parseJsonResponse(response);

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

      const data = await parseJsonResponse(response);

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminData");
        navigate("/admin-login", { replace: true });
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to update product");
      }

      setSuccess("Product updated successfully!");
      showToast({
        type: "success",
        title: "Product Updated",
        message: `"${form.name}" has been updated.`,
      });
      cancelEdit();
      await fetchProducts();
    } catch (err) {
      console.error("Update product error:", err);
      setError(err.message || "Failed to update product");
      showToast({
        type: "error",
        title: "Update Failed",
        message: err.message || "Failed to update product",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    const confirmed = await showConfirm({
      title: "Delete Product",
      message: `Are you sure you want to delete "${product.name}"?`,
      confirmText: "Delete",
      cancelText: "Cancel",
      danger: true,
    });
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

      const data = await parseJsonResponse(response);

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminData");
        navigate("/admin-login", { replace: true });
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to delete product");
      }

      setSuccess("Product deleted successfully!");
      showToast({
        type: "info",
        title: "Product Deleted",
        message: `"${product.name}" deleted from catalog.`,
      });
      setProducts((prev) =>
        prev.filter((item) => (item.id ?? item._id) !== targetId)
      );
      if (editingProduct && (editingProduct.id ?? editingProduct._id) === targetId) {
        cancelEdit();
      }
    } catch (err) {
      console.error("Delete product error:", err);
      setError(err.message || "Failed to delete product");
      showToast({
        type: "error",
        title: "Delete Failed",
        message: err.message || "Failed to delete product",
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="w-full min-h-screen p-[30px] max-[900px]:p-[22px] max-[600px]:p-[15px] bg-[#0d0d0f] text-[#f5f5f5] box-border font-[Arial,Helvetica,sans-serif]">
      <div className="flex max-[600px]:flex-col justify-between items-center max-[600px]:items-start gap-[20px] max-[600px]:gap-[15px] mb-[30px]">
        <div>
          <h1 className="m-0 mb-[8px] text-[30px] max-[900px]:text-[26px] max-[600px]:text-[23px] font-bold text-[#ffffff]">
            Manage Products
          </h1>
          <p className="m-0 text-[#a5a5a5] text-[15px] max-[600px]:text-[13px]">
            View, edit, and remove instruments from your catalog
          </p>
        </div>

        <button
          type="button"
          className="flex max-[600px]:w-full items-center justify-center gap-[9px] py-[11px] px-[16px] bg-[#222226] text-[#ffffff] border border-[#38383d] rounded-[8px] text-[14px] cursor-pointer transition-all duration-200 hover:bg-[#303035] hover:border-[#ff5145] disabled:opacity-60 disabled:cursor-not-allowed"
          onClick={fetchProducts}
          disabled={loading}
        >
          <RefreshCw size={17} />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      <div className="flex items-center gap-[18px] w-fit max-[600px]:w-full min-w-[160px] p-[22px] mb-[30px] bg-[#1c1c20] border border-[#29292e] rounded-[12px] box-border">
        <Package size={28} className="text-[#f5f5f5]" />
        <div>
          <span className="block mb-[7px] text-[#a5a5a5] text-[13px]">
            Total Products
          </span>
          <h2 className="m-0 text-[27px] text-[#ffffff] font-bold">
            {products.length}
          </h2>
        </div>
      </div>

      {error && (
        <div className="py-[14px] px-[18px] mb-[20px] bg-[rgba(255,70,70,0.1)] text-[#ff7777] border border-[rgba(255,70,70,0.3)] rounded-[8px] text-[14px]">
          {error}
        </div>
      )}
      {success && (
        <div className="py-[14px] px-[18px] mb-[20px] bg-[rgba(50,200,120,0.1)] text-[#65d99b] border border-[rgba(50,200,120,0.3)] rounded-[8px] text-[14px]">
          {success}
        </div>
      )}

      {editingProduct && (
        <form
          className="w-full p-[25px] max-[900px]:p-[20px] max-[600px]:p-[16px] mb-[30px] bg-[#1c1c20] border border-[#35353b] rounded-[12px] box-border animate-[adminEditFadeIn_0.25s_ease]"
          onSubmit={handleUpdate}
        >
          <div className="flex justify-between items-center gap-[15px] pb-[20px] mb-[25px] border-b border-[#35353b]">
            <div>
              <h2 className="m-0 mb-[7px] text-[#ffffff] text-[24px] max-[600px]:text-[21px] font-bold">
                Edit Product
              </h2>
              <p className="m-0 text-[#a5a5a5] text-[14px]">
                Update details for {editingProduct.name}
              </p>
            </div>

            <button
              type="button"
              className="flex items-center justify-center w-[38px] h-[38px] bg-[#29292e] text-[#ffffff] border border-[#414147] rounded-[8px] cursor-pointer transition-all duration-200 hover:bg-[#c83232] hover:border-[#c83232] disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={cancelEdit}
              disabled={saving}
              aria-label="Close edit form"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-2 max-[600px]:grid-cols-1 gap-[22px] max-[600px]:gap-[18px] mb-[22px]">
            <label className="flex flex-col gap-[10px] text-[#e5e5e5] text-[14px] font-semibold">
              Product Name
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                className="w-full py-[13px] px-[14px] bg-[#111114] text-[#ffffff] border border-[#39393f] rounded-[8px] outline-none text-[14px] font-normal box-border transition-[border-color] duration-200 focus:border-[#ff5145] focus:shadow-[0_0_0_2px_rgba(255,81,69,0.12)]"
              />
            </label>

            <label className="flex flex-col gap-[10px] text-[#e5e5e5] text-[14px] font-semibold">
              Brand
              <input
                type="text"
                name="brand"
                value={form.brand}
                onChange={handleChange}
                className="w-full py-[13px] px-[14px] bg-[#111114] text-[#ffffff] border border-[#39393f] rounded-[8px] outline-none text-[14px] font-normal box-border transition-[border-color] duration-200 focus:border-[#ff5145] focus:shadow-[0_0_0_2px_rgba(255,81,69,0.12)]"
              />
            </label>

            <label className="flex flex-col gap-[10px] text-[#e5e5e5] text-[14px] font-semibold">
              Category
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                required
                className="w-full py-[13px] px-[14px] bg-[#111114] text-[#ffffff] border border-[#39393f] rounded-[8px] outline-none text-[14px] font-normal box-border cursor-pointer transition-[border-color] duration-200 focus:border-[#ff5145] focus:shadow-[0_0_0_2px_rgba(255,81,69,0.12)]"
              >
                <option value="" className="bg-[#1c1c20] text-[#ffffff]">Select category</option>
                <option value="Acoustic" className="bg-[#1c1c20] text-[#ffffff]">Acoustic Guitar</option>
                <option value="Electric" className="bg-[#1c1c20] text-[#ffffff]">Electric Guitar</option>
                <option value="Bass" className="bg-[#1c1c20] text-[#ffffff]">Bass Guitar</option>
                <option value="Accessories" className="bg-[#1c1c20] text-[#ffffff]">Accessories</option>
              </select>
            </label>

            <label className="flex flex-col gap-[10px] text-[#e5e5e5] text-[14px] font-semibold">
              Price (₹)
              <input
                type="number"
                name="price"
                min="0"
                value={form.price}
                onChange={handleChange}
                required
                className="w-full py-[13px] px-[14px] bg-[#111114] text-[#ffffff] border border-[#39393f] rounded-[8px] outline-none text-[14px] font-normal box-border transition-[border-color] duration-200 focus:border-[#ff5145] focus:shadow-[0_0_0_2px_rgba(255,81,69,0.12)]"
              />
            </label>

            <label className="flex flex-col gap-[10px] text-[#e5e5e5] text-[14px] font-semibold">
              Stock
              <input
                type="number"
                name="stock"
                min="0"
                value={form.stock}
                onChange={handleChange}
                required
                className="w-full py-[13px] px-[14px] bg-[#111114] text-[#ffffff] border border-[#39393f] rounded-[8px] outline-none text-[14px] font-normal box-border transition-[border-color] duration-200 focus:border-[#ff5145] focus:shadow-[0_0_0_2px_rgba(255,81,69,0.12)]"
              />
            </label>
          </div>

          <label className="flex flex-col gap-[10px] text-[#e5e5e5] text-[14px] font-semibold mb-[22px]">
            Description
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              className="w-full py-[13px] px-[14px] bg-[#111114] text-[#ffffff] border border-[#39393f] rounded-[8px] outline-none text-[14px] font-normal box-border resize-y min-h-[110px] leading-[1.6] transition-[border-color] duration-200 focus:border-[#ff5145] focus:shadow-[0_0_0_2px_rgba(255,81,69,0.12)]"
            />
          </label>

          <label className="flex flex-col gap-[10px] text-[#e5e5e5] text-[14px] font-semibold mb-[12px]">
            Replace Image (optional)
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="w-full p-[12px] bg-[#111114] text-[#d5d5d5] font-normal border border-dashed border-[#48484f] rounded-[8px] box-border cursor-pointer file:py-[9px] file:px-[13px] file:mr-[12px] file:bg-[#303035] file:text-[#ffffff] file:border-none file:rounded-[6px] file:cursor-pointer hover:file:bg-[#414147]"
            />
          </label>

          {selectedImage && (
            <p className="mt-[10px] mb-[20px] text-[#ff8b82] text-[13px] break-words">
              Selected: {selectedImage.name}
            </p>
          )}

          <div className="flex max-[600px]:flex-col items-center max-[600px]:items-stretch gap-[12px] mt-[25px]">
            <button
              type="submit"
              className="flex max-[600px]:w-full items-center justify-center py-[13px] px-[22px] bg-[#ff5145] text-[#ffffff] border-none rounded-[8px] text-[14px] font-semibold cursor-pointer transition-all duration-200 hover:bg-[#e94338] hover:-translate-y-[1px] disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>

            <button
              type="button"
              className="max-[600px]:w-full py-[13px] px-[22px] bg-[#29292e] text-[#ffffff] border border-[#414147] rounded-[8px] text-[14px] cursor-pointer transition-all duration-200 hover:bg-[#38383e] disabled:opacity-60 disabled:cursor-not-allowed"
              onClick={cancelEdit}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="w-full overflow-x-auto bg-[#1c1c20] border border-[#29292e] rounded-[12px]">
        {loading ? (
          <p className="p-[18px] text-[#bdbdc3] text-[15px] text-center">Loading products...</p>
        ) : products.length === 0 ? (
          <p className="p-[18px] text-[#bdbdc3] text-[15px] text-center">No products found.</p>
        ) : (
          <table className="w-full min-w-[900px] max-[900px]:min-w-[850px] border-collapse text-[#ffffff] text-[14px]">
            <thead className="bg-[#252529]">
              <tr>
                <th className="py-[18px] px-[14px] text-[#bdbdc3] text-left text-[13px] font-semibold whitespace-nowrap border-b border-[#35353b]">Image</th>
                <th className="py-[18px] px-[14px] text-[#bdbdc3] text-left text-[13px] font-semibold whitespace-nowrap border-b border-[#35353b]">ID</th>
                <th className="py-[18px] px-[14px] text-[#bdbdc3] text-left text-[13px] font-semibold whitespace-nowrap border-b border-[#35353b]">Name</th>
                <th className="py-[18px] px-[14px] text-[#bdbdc3] text-left text-[13px] font-semibold whitespace-nowrap border-b border-[#35353b]">Brand</th>
                <th className="py-[18px] px-[14px] text-[#bdbdc3] text-left text-[13px] font-semibold whitespace-nowrap border-b border-[#35353b]">Category</th>
                <th className="py-[18px] px-[14px] text-[#bdbdc3] text-left text-[13px] font-semibold whitespace-nowrap border-b border-[#35353b]">Price</th>
                <th className="py-[18px] px-[14px] text-[#bdbdc3] text-left text-[13px] font-semibold whitespace-nowrap border-b border-[#35353b]">Stock</th>
                <th className="py-[18px] px-[14px] text-[#bdbdc3] text-left text-[13px] font-semibold whitespace-nowrap border-b border-[#35353b]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const rowKey = product._id || product.id;
                const actionId = product.id ?? product._id;

                return (
                  <tr
                    key={rowKey}
                    className="border-b border-[#35353b] last:border-b-0 transition-[background] duration-200 hover:bg-[#242428]"
                  >
                    <td className="py-[15px] px-[14px] align-middle">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="block w-[55px] h-[55px] object-contain bg-[#ffffff] rounded-[7px] p-[4px] box-border"
                      />
                    </td>
                    <td className="py-[15px] px-[14px] align-middle">{product.id ?? "—"}</td>
                    <td className="py-[15px] px-[14px] align-middle">{product.name}</td>
                    <td className="py-[15px] px-[14px] align-middle">{product.brand || "—"}</td>
                    <td className="py-[15px] px-[14px] align-middle">{product.category}</td>
                    <td className="py-[15px] px-[14px] align-middle">₹{Number(product.price || 0).toLocaleString("en-IN")}</td>
                    <td className="py-[15px] px-[14px] align-middle">{product.stock ?? 0}</td>
                    <td className="py-[15px] px-[14px] align-middle">
                      <div className="flex max-[600px]:flex-col items-center max-[600px]:items-stretch gap-[10px]">
                        <button
                          type="button"
                          className="inline-flex max-[600px]:w-full items-center justify-center gap-[7px] py-[9px] px-[13px] bg-[#34343a] text-[#ffffff] border border-[#48484f] rounded-[7px] text-[13px] cursor-pointer transition-all duration-200 hover:bg-[#4a4a52] hover:border-[#777780] disabled:opacity-50 disabled:cursor-not-allowed"
                          onClick={() => startEdit(product)}
                          disabled={saving || deletingId === actionId}
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          type="button"
                          className="inline-flex max-[600px]:w-full items-center justify-center gap-[7px] py-[9px] px-[13px] bg-[#c83232] text-[#ffffff] border border-[#c83232] rounded-[7px] text-[13px] cursor-pointer transition-all duration-200 hover:bg-[#e23d3d] hover:border-[#e23d3d] disabled:opacity-50 disabled:cursor-not-allowed"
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
