import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  TicketPercent,
  Plus,
  Search,
  Trash2,
  RefreshCw,
  CheckCircle2,
  Ban,
} from "lucide-react";
import { authorizedFetch, parseJsonResponse } from "../context/apiHelper";
import { useModal } from "../context/modalContext";
import { useToast } from "../context/toastContext";
import { useDebounce } from "../hooks/useDebounce";

const API_URL = "http://localhost:5000/api/coupons";

function AdminCoupons() {
  const navigate = useNavigate();
  const { showConfirm } = useModal();
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [renderedAt] = useState(() => Date.now());

  const [form, setForm] = useState({
    code: "",
    description: "",
    discountType: "PERCENT",
    discountValue: "",
    minOrderAmount: "",
    maxDiscount: "",
    expiresAt: "",
    usageLimit: "",
    perUserLimit: "1",
  });

  const fetchCoupons = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const qs = debouncedSearch.trim()
        ? `?search=${encodeURIComponent(debouncedSearch.trim())}`
        : "";

      const response = await authorizedFetch(
        `${API_URL}/admin${qs}`,
        { method: "GET" },
        "admin",
        navigate
      );
      if (!response) return;

      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to fetch coupons");
      }

      setCoupons(Array.isArray(data.coupons) ? data.coupons : []);
    } catch (err) {
      setError(err.message || "Unable to load coupons");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, navigate]);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === "code" ? value.toUpperCase() : value,
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      setSaving(true);
      const response = await authorizedFetch(
        `${API_URL}/admin`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            discountValue: Number(form.discountValue),
            minOrderAmount: form.minOrderAmount ? Number(form.minOrderAmount) : 0,
            maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
            usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
            perUserLimit: form.perUserLimit ? Number(form.perUserLimit) : 1,
          }),
        },
        "admin",
        navigate
      );
      if (!response) return;

      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to create coupon");
      }

      setSuccess(`Coupon "${data.coupon.code}" created successfully!`);
      showToast({
        type: "success",
        title: "Coupon Created",
        message: `Coupon "${data.coupon.code}" is now saved.`,
      });
      setForm({
        code: "",
        description: "",
        discountType: "PERCENT",
        discountValue: "",
        minOrderAmount: "",
        maxDiscount: "",
        expiresAt: "",
        usageLimit: "",
        perUserLimit: "1",
      });
      await fetchCoupons();
    } catch (err) {
      setError(err.message || "Unable to create coupon");
      showToast({
        type: "error",
        title: "Coupon Error",
        message: err.message || "Unable to create coupon",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (coupon) => {
    try {
      setError("");
      setSuccess("");

      const response = await authorizedFetch(
        `${API_URL}/admin/${coupon._id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !coupon.isActive }),
        },
        "admin",
        navigate
      );
      if (!response) return;

      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to update coupon");
      }

      setCoupons((prev) =>
        prev.map((c) => (c._id === coupon._id ? data.coupon : c))
      );
      setSuccess(
        `Coupon "${coupon.code}" ${data.coupon.isActive ? "activated" : "deactivated"}`
      );
      showToast({
        type: "success",
        title: "Coupon Updated",
        message: `Coupon "${coupon.code}" ${data.coupon.isActive ? "activated" : "deactivated"}.`,
      });
    } catch (err) {
      setError(err.message || "Unable to update coupon");
      showToast({
        type: "error",
        title: "Update Failed",
        message: err.message || "Unable to update coupon",
      });
    }
  };

  const handleDelete = async (coupon) => {
    const confirmed = await showConfirm({
      title: "Delete Coupon",
      message: `Are you sure you want to delete coupon "${coupon.code}"?`,
      confirmText: "Delete",
      cancelText: "Cancel",
      danger: true,
    });
    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      const response = await authorizedFetch(
        `${API_URL}/admin/${coupon._id}`,
        { method: "DELETE" },
        "admin",
        navigate
      );
      if (!response) return;

      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to delete coupon");
      }

      setCoupons((prev) => prev.filter((c) => c._id !== coupon._id));
      setSuccess(`Coupon "${coupon.code}" deleted`);
      showToast({
        type: "info",
        title: "Coupon Deleted",
        message: `Coupon "${coupon.code}" removed.`,
      });
    } catch (err) {
      setError(err.message || "Unable to delete coupon");
      showToast({
        type: "error",
        title: "Delete Failed",
        message: err.message || "Unable to delete coupon",
      });
    }
  };

  const activeCount = coupons.filter(
    (c) => c.isActive && new Date(c.expiresAt).getTime() > renderedAt
  ).length;

  return (
    <div className="min-h-screen p-[30px] max-[600px]:p-[16px] bg-[#0d0d0f] text-white font-[Arial,Helvetica,sans-serif]">
      <div className="flex flex-wrap justify-between items-center gap-[16px] mb-[26px]">
        <div>
          <p className="text-[#888] text-[13px] mb-[6px]">Admin / Coupons</p>
          <h1 className="text-[30px] max-[600px]:text-[24px] font-bold m-0">
            Coupon Management
          </h1>
          <p className="text-[#999] text-[14px] mt-[6px]">
            Create promo codes, discount rules, and track redemptions
          </p>
        </div>

        <button
          type="button"
          onClick={fetchCoupons}
          disabled={loading}
          className="flex items-center gap-[8px] py-[10px] px-[16px] bg-[#1a1a1d] border border-[#323238] rounded-[8px] text-white cursor-pointer hover:border-[#ff5145]"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* KPI SUMMARY */}
      <div className="grid grid-cols-3 max-[800px]:grid-cols-1 gap-[16px] mb-[26px]">
        <div className="p-[20px] bg-[#171719] border border-[#29292d] rounded-[12px] flex items-center justify-between">
          <div>
            <span className="text-[#999] text-[13px]">Total Coupons</span>
            <h2 className="text-[26px] font-bold mt-[6px]">{coupons.length}</h2>
          </div>
          <TicketPercent size={26} className="text-[#ff5145]" />
        </div>

        <div className="p-[20px] bg-[#171719] border border-[#29292d] rounded-[12px] flex items-center justify-between">
          <div>
            <span className="text-[#999] text-[13px]">Active Coupons</span>
            <h2 className="text-[26px] font-bold mt-[6px]">{activeCount}</h2>
          </div>
          <CheckCircle2 size={26} className="text-[#4ade80]" />
        </div>

        <div className="p-[20px] bg-[#171719] border border-[#29292d] rounded-[12px] flex items-center justify-between">
          <div>
            <span className="text-[#999] text-[13px]">Total Redemptions</span>
            <h2 className="text-[26px] font-bold mt-[6px]">
              {coupons.reduce((sum, c) => sum + Number(c.usedCount || 0), 0)}
            </h2>
          </div>
          <Plus size={26} className="text-[#79baff]" />
        </div>
      </div>

      {error && (
        <div className="mb-[18px] p-[14px] bg-[#3d2020] border border-[#713333] rounded-[8px] text-[#ff9999] text-[13px]">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-[18px] p-[14px] bg-[#14271d] border border-[#28543b] rounded-[8px] text-[#75db9c] text-[13px]">
          {success}
        </div>
      )}

      {/* CREATE COUPON FORM */}
      <form
        onSubmit={handleCreate}
        className="p-[24px] max-[600px]:p-[16px] mb-[26px] bg-[#171719] border border-[#29292d] rounded-[14px]"
      >
        <h2 className="text-[18px] font-bold mb-[18px] flex items-center gap-[8px]">
          <Plus size={18} className="text-[#ff5145]" />
          Create New Coupon
        </h2>

        <div className="grid grid-cols-3 max-[900px]:grid-cols-2 max-[580px]:grid-cols-1 gap-[14px]">
          <div>
            <label className="block text-[12px] text-[#bbb] mb-[6px]">
              Coupon Code *
            </label>
            <input
              type="text"
              name="code"
              value={form.code}
              onChange={handleChange}
              placeholder="e.g. RHYTHM10"
              required
              className="w-full p-[11px] bg-[#0e0e10] border border-[#343438] rounded-[8px] text-white outline-none text-[13px] focus:border-[#ff5145]"
            />
          </div>

          <div>
            <label className="block text-[12px] text-[#bbb] mb-[6px]">
              Discount Type *
            </label>
            <select
              name="discountType"
              value={form.discountType}
              onChange={handleChange}
              className="w-full p-[11px] bg-[#0e0e10] border border-[#343438] rounded-[8px] text-white outline-none text-[13px] focus:border-[#ff5145]"
            >
              <option value="PERCENT">Percentage (%)</option>
              <option value="FLAT">Flat Amount (₹)</option>
            </select>
          </div>

          <div>
            <label className="block text-[12px] text-[#bbb] mb-[6px]">
              Discount Value *
            </label>
            <input
              type="number"
              name="discountValue"
              min="1"
              max={form.discountType === "PERCENT" ? "100" : undefined}
              value={form.discountValue}
              onChange={handleChange}
              placeholder={form.discountType === "PERCENT" ? "10" : "500"}
              required
              className="w-full p-[11px] bg-[#0e0e10] border border-[#343438] rounded-[8px] text-white outline-none text-[13px] focus:border-[#ff5145]"
            />
          </div>

          <div>
            <label className="block text-[12px] text-[#bbb] mb-[6px]">
              Min Order Amount (₹)
            </label>
            <input
              type="number"
              name="minOrderAmount"
              min="0"
              value={form.minOrderAmount}
              onChange={handleChange}
              placeholder="1000"
              className="w-full p-[11px] bg-[#0e0e10] border border-[#343438] rounded-[8px] text-white outline-none text-[13px] focus:border-[#ff5145]"
            />
          </div>

          <div>
            <label className="block text-[12px] text-[#bbb] mb-[6px]">
              Max Discount Cap (₹)
            </label>
            <input
              type="number"
              name="maxDiscount"
              min="0"
              value={form.maxDiscount}
              onChange={handleChange}
              placeholder="Optional for %"
              className="w-full p-[11px] bg-[#0e0e10] border border-[#343438] rounded-[8px] text-white outline-none text-[13px] focus:border-[#ff5145]"
            />
          </div>

          <div>
            <label className="block text-[12px] text-[#bbb] mb-[6px]">
              Expiry Date *
            </label>
            <input
              type="date"
              name="expiresAt"
              value={form.expiresAt}
              onChange={handleChange}
              required
              className="w-full p-[11px] bg-[#0e0e10] border border-[#343438] rounded-[8px] text-white outline-none text-[13px] focus:border-[#ff5145]"
            />
          </div>

          <div>
            <label className="block text-[12px] text-[#bbb] mb-[6px]">
              Total Usage Limit
            </label>
            <input
              type="number"
              name="usageLimit"
              min="1"
              value={form.usageLimit}
              onChange={handleChange}
              placeholder="Unlimited"
              className="w-full p-[11px] bg-[#0e0e10] border border-[#343438] rounded-[8px] text-white outline-none text-[13px] focus:border-[#ff5145]"
            />
          </div>

          <div>
            <label className="block text-[12px] text-[#bbb] mb-[6px]">
              Per-User Limit
            </label>
            <input
              type="number"
              name="perUserLimit"
              min="1"
              value={form.perUserLimit}
              onChange={handleChange}
              className="w-full p-[11px] bg-[#0e0e10] border border-[#343438] rounded-[8px] text-white outline-none text-[13px] focus:border-[#ff5145]"
            />
          </div>

          <div>
            <label className="block text-[12px] text-[#bbb] mb-[6px]">
              Description
            </label>
            <input
              type="text"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="10% off on guitars"
              className="w-full p-[11px] bg-[#0e0e10] border border-[#343438] rounded-[8px] text-white outline-none text-[13px] focus:border-[#ff5145]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="mt-[18px] py-[11px] px-[22px] bg-[#ff5145] border-0 rounded-[8px] text-white text-[14px] font-semibold cursor-pointer hover:bg-[#e83d32] disabled:opacity-60"
        >
          {saving ? "Creating..." : "Create Coupon"}
        </button>
      </form>

      {/* COUPONS TABLE */}
      <div className="bg-[#171719] border border-[#29292d] rounded-[14px] overflow-hidden">
        <div className="p-[20px] border-b border-[#29292d] flex flex-wrap items-center justify-between gap-[14px]">
          <h2 className="text-[18px] font-bold m-0">All Coupons</h2>

          <div className="flex items-center gap-[10px] px-[12px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] w-[280px] max-w-full">
            <Search size={16} className="text-[#888]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search coupon code..."
              className="w-full py-[10px] bg-transparent border-0 outline-none text-white text-[13px]"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-[40px] text-center text-[#888]">Loading coupons...</div>
        ) : coupons.length === 0 ? (
          <div className="p-[40px] text-center text-[#888]">
            No coupons found. Create one above!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="bg-[#111113] text-[#999] border-b border-[#29292d]">
                  <th className="p-[14px]">Code</th>
                  <th className="p-[14px]">Discount</th>
                  <th className="p-[14px]">Min Order</th>
                  <th className="p-[14px]">Usage</th>
                  <th className="p-[14px]">Expires</th>
                  <th className="p-[14px]">Status</th>
                  <th className="p-[14px]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((coupon) => {
                  const isExpired =
                    new Date(coupon.expiresAt).getTime() <= renderedAt;
                  return (
                    <tr
                      key={coupon._id}
                      className="border-b border-[#232328] hover:bg-[#1c1c20]"
                    >
                      <td className="p-[14px]">
                        <strong className="text-[#ff6257] tracking-[0.8px]">
                          {coupon.code}
                        </strong>
                        {coupon.description && (
                          <p className="text-[#888] text-[12px] mt-[3px] m-0">
                            {coupon.description}
                          </p>
                        )}
                      </td>
                      <td className="p-[14px]">
                        {coupon.discountType === "PERCENT"
                          ? `${coupon.discountValue}%${
                              coupon.maxDiscount
                                ? ` (max ₹${coupon.maxDiscount})`
                                : ""
                            }`
                          : `₹${Number(coupon.discountValue).toLocaleString("en-IN")}`}
                      </td>
                      <td className="p-[14px]">
                        ₹{Number(coupon.minOrderAmount || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="p-[14px]">
                        {coupon.usedCount || 0} /{" "}
                        {coupon.usageLimit ?? "∞"}
                      </td>
                      <td className="p-[14px]">
                        {new Date(coupon.expiresAt).toLocaleDateString("en-IN")}
                      </td>
                      <td className="p-[14px]">
                        <span
                          className={`inline-block py-[4px] px-[10px] rounded-[20px] text-[11px] font-bold ${
                            isExpired
                              ? "bg-[#3d2020] text-[#ff8888]"
                              : coupon.isActive
                              ? "bg-[#193626] text-[#75db9c]"
                              : "bg-[#2c2c32] text-[#aaa]"
                          }`}
                        >
                          {isExpired
                            ? "Expired"
                            : coupon.isActive
                            ? "Active"
                            : "Inactive"}
                        </span>
                      </td>
                      <td className="p-[14px]">
                        <div className="flex items-center gap-[8px]">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(coupon)}
                            title={coupon.isActive ? "Deactivate" : "Activate"}
                            className="p-[8px] bg-[#222228] border border-[#34343c] rounded-[7px] text-[#ddd] cursor-pointer hover:border-[#ff5145]"
                          >
                            {coupon.isActive ? (
                              <Ban size={15} />
                            ) : (
                              <CheckCircle2 size={15} />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(coupon)}
                            title="Delete coupon"
                            className="p-[8px] bg-[#222228] border border-[#34343c] rounded-[7px] text-[#ff7777] cursor-pointer hover:bg-[#3d2020]"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminCoupons;
