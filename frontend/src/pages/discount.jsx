
import React, { useEffect, useState } from "react";
import {
  TicketPercent,
  Plus,
  Trash2,
  Edit,
  X,
  Search,
  Tag,
  CalendarDays,
  Percent,
  IndianRupee,
  ToggleLeft,
  ToggleRight,
  Copy,
} from "lucide-react";

import "../style/discount.css";

const API_URL = "http://localhost:3000/api/coupons";

function Discount() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    code: "",
    discountType: "percentage",
    discountValue: "",
    minOrderAmount: 0,
    maxDiscount: "",
    expiryDate: "",
    usageLimit: 100,
    isActive: true,
  });

  const token = localStorage.getItem("token");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  // FETCH COUPONS
  const fetchCoupons = async () => {
    try {
      setLoading(true);

      const response = await fetch(API_URL, {
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch coupons");
      }

      setCoupons(Array.isArray(data) ? data : data.coupons || []);
    } catch (error) {
      console.error("Fetch coupons error:", error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  // INPUT CHANGE
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // RESET FORM
  const resetForm = () => {
    setForm({
      code: "",
      discountType: "percentage",
      discountValue: "",
      minOrderAmount: 0,
      maxDiscount: "",
      expiryDate: "",
      usageLimit: 100,
      isActive: true,
    });

    setEditingId(null);
    setShowForm(false);
  };

  // CREATE / UPDATE COUPON
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.code.trim()) {
      alert("Please enter coupon code");
      return;
    }

    if (!form.discountValue || Number(form.discountValue) <= 0) {
      alert("Please enter a valid discount value");
      return;
    }

    if (!form.expiryDate) {
      alert("Please select expiry date");
      return;
    }

    try {
      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers,
        body: JSON.stringify({
          ...form,
          code: form.code.trim().toUpperCase(),
          discountValue: Number(form.discountValue),
          minOrderAmount: Number(form.minOrderAmount),
          maxDiscount:
            form.maxDiscount === ""
              ? null
              : Number(form.maxDiscount),
          usageLimit: Number(form.usageLimit),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save coupon");
      }

      alert(
        editingId
          ? "Coupon updated successfully!"
          : "Coupon created successfully!"
      );

      resetForm();
      fetchCoupons();
    } catch (error) {
      console.error("Save coupon error:", error);
      alert(error.message);
    }
  };

  // EDIT COUPON
  const handleEdit = (coupon) => {
    setForm({
      code: coupon.code || "",
      discountType: coupon.discountType || "percentage",
      discountValue: coupon.discountValue || "",
      minOrderAmount: coupon.minOrderAmount || 0,
      maxDiscount: coupon.maxDiscount ?? "",
      expiryDate: coupon.expiryDate
        ? new Date(coupon.expiryDate).toISOString().split("T")[0]
        : "",
      usageLimit: coupon.usageLimit ?? 100,
      isActive: coupon.isActive ?? true,
    });

    setEditingId(coupon._id);
    setShowForm(true);
  };

  // DELETE COUPON
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this coupon?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete coupon");
      }

      alert("Coupon deleted successfully!");
      fetchCoupons();
    } catch (error) {
      alert(error.message);
    }
  };

  // TOGGLE STATUS
  const toggleStatus = async (coupon) => {
    try {
      const response = await fetch(`${API_URL}/${coupon._id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          isActive: !coupon.isActive,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update status");
      }

      fetchCoupons();
    } catch (error) {
      alert(error.message);
    }
  };

  // COPY COUPON CODE
  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    alert("Coupon code copied!");
  };

  // SEARCH
  const filteredCoupons = coupons.filter((coupon) =>
    coupon.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="discount-page">

      {/* HEADER */}
      <div className="discount-header">
        <div>
          <span className="discount-subtitle">
            RHYTHM ADMINISTRATION
          </span>

          <h1>Discount Coupons</h1>

          <p>
            Create and manage special offers for your customers.
          </p>
        </div>

        <button
          className="discount-add-btn"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          <Plus size={19} />
          Create Coupon
        </button>
      </div>

      {/* STATISTICS */}
      <div className="discount-stats">

        <div className="discount-stat-card">
          <div className="discount-stat-icon purple">
            <TicketPercent />
          </div>
          <div>
            <h3>{coupons.length}</h3>
            <p>Total Coupons</p>
          </div>
        </div>

        <div className="discount-stat-card">
          <div className="discount-stat-icon green">
            <Tag />
          </div>
          <div>
            <h3>
              {coupons.filter((c) => c.isActive).length}
            </h3>
            <p>Active Coupons</p>
          </div>
        </div>

        <div className="discount-stat-card">
          <div className="discount-stat-icon orange">
            <Percent />
          </div>
          <div>
            <h3>
              {coupons.reduce(
                (total, c) => total + (c.usedCount || 0),
                0
              )}
            </h3>
            <p>Total Redemptions</p>
          </div>
        </div>

      </div>

      {/* COUPON LIST */}
      <div className="discount-content">

        <div className="discount-list-header">
          <div>
            <h2>All Coupons</h2>
            <p>Manage your store's discount offers</p>
          </div>

          <div className="discount-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search coupon..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="discount-empty">
            Loading coupons...
          </div>
        ) : filteredCoupons.length === 0 ? (
          <div className="discount-empty">
            <TicketPercent size={45} />
            <h3>No coupons found</h3>
            <p>Create your first discount coupon.</p>
          </div>
        ) : (

          <div className="discount-table-wrapper">
            <table className="discount-table">

              <thead>
                <tr>
                  <th>Coupon</th>
                  <th>Discount</th>
                  <th>Min. Order</th>
                  <th>Usage</th>
                  <th>Expiry Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredCoupons.map((coupon) => (
                  <tr key={coupon._id}>

                    <td>
                      <div className="discount-code-cell">
                        <div className="discount-code-icon">
                          <TicketPercent size={18} />
                        </div>

                        <div>
                          <strong>{coupon.code}</strong>
                          <span>RHYTHM OFFER</span>
                        </div>

                        <button
                          className="discount-copy-btn"
                          onClick={() => copyCode(coupon.code)}
                          title="Copy code"
                        >
                          <Copy size={15} />
                        </button>
                      </div>
                    </td>

                    <td>
                      <strong className="discount-value">
                        {coupon.discountType === "percentage"
                          ? `${coupon.discountValue}%`
                          : `₹${coupon.discountValue}`}
                      </strong>
                    </td>

                    <td>
                      ₹{coupon.minOrderAmount || 0}
                    </td>

                    <td>
                      {coupon.usedCount || 0} / {coupon.usageLimit}
                    </td>

                    <td>
                      {new Date(coupon.expiryDate).toLocaleDateString(
                        "en-IN"
                      )}
                    </td>

                    <td>
                      <span
                        className={`discount-status ${
                          coupon.isActive ? "active" : "inactive"
                        }`}
                      >
                        {coupon.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <div className="discount-actions">

                        <button
                          title="Edit coupon"
                          onClick={() => handleEdit(coupon)}
                        >
                          <Edit size={17} />
                        </button>

                        <button
                          title="Toggle status"
                          onClick={() => toggleStatus(coupon)}
                        >
                          {coupon.isActive ? (
                            <ToggleRight size={21} />
                          ) : (
                            <ToggleLeft size={21} />
                          )}
                        </button>

                        <button
                          title="Delete coupon"
                          className="delete"
                          onClick={() => handleDelete(coupon._id)}
                        >
                          <Trash2 size={17} />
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

      {/* CREATE / EDIT MODAL */}
      {showForm && (
        <div className="discount-modal-overlay">

          <div className="discount-modal">

            <div className="discount-modal-header">
              <div>
                <span>RHYTHM OFFERS</span>
                <h2>
                  {editingId ? "Edit Coupon" : "Create Coupon"}
                </h2>
              </div>

              <button
                className="discount-close-btn"
                onClick={resetForm}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="discount-form-group">
                <label>Coupon Code</label>
                <input
                  type="text"
                  name="code"
                  placeholder="Example: RHYTHM20"
                  value={form.code}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="discount-form-row">

                <div className="discount-form-group">
                  <label>Discount Type</label>
                  <select
                    name="discountType"
                    value={form.discountType}
                    onChange={handleChange}
                  >
                    <option value="percentage">
                      Percentage (%)
                    </option>
                    <option value="fixed">
                      Fixed Amount (₹)
                    </option>
                  </select>
                </div>

                <div className="discount-form-group">
                  <label>Discount Value</label>
                  <input
                    type="number"
                    name="discountValue"
                    placeholder="20"
                    min="1"
                    value={form.discountValue}
                    onChange={handleChange}
                    required
                  />
                </div>

              </div>

              <div className="discount-form-row">

                <div className="discount-form-group">
                  <label>Minimum Order Amount (₹)</label>
                  <input
                    type="number"
                    name="minOrderAmount"
                    min="0"
                    value={form.minOrderAmount}
                    onChange={handleChange}
                  />
                </div>

                <div className="discount-form-group">
                  <label>Maximum Discount (₹)</label>
                  <input
                    type="number"
                    name="maxDiscount"
                    min="0"
                    placeholder="Optional"
                    value={form.maxDiscount}
                    onChange={handleChange}
                  />
                </div>

              </div>

              <div className="discount-form-row">

                <div className="discount-form-group">
                  <label>Expiry Date</label>
                  <input
                    type="date"
                    name="expiryDate"
                    min={new Date().toLocaleDateString("en-CA")}
                    value={form.expiryDate}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="discount-form-group">
                  <label>Usage Limit</label>
                  <input
                    type="number"
                    name="usageLimit"
                    min="1"
                    value={form.usageLimit}
                    onChange={handleChange}
                    required
                  />
                </div>

              </div>

              <label className="discount-active-checkbox">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      isActive: e.target.checked,
                    })
                  }
                />
                Activate this coupon
              </label>

              <div className="discount-form-buttons">

                <button
                  type="button"
                  className="discount-cancel-btn"
                  onClick={resetForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="discount-submit-btn"
                >
                  {editingId ? "Update Coupon" : "Create Coupon"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}

export default Discount;
