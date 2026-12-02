
import { useEffect, useState } from "react";

import {
  Search,
  Pencil,
  Trash2,
  Users,
  RefreshCw,
  Mail,
  Phone,
  CalendarDays,
} from "lucide-react";

import "../style/admincss/userManagement.css";

const API_URL = "http://localhost:5000/api/admin/users";

function UserManagement() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editingUser, setEditingUser] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
  });

  // ========================================
  // GET ADMIN JWT TOKEN
  // ========================================

  const getToken = () => {
    return (
      localStorage.getItem("rhythm-token") ||
      localStorage.getItem("adminToken") ||
      localStorage.getItem("token")
    );
  };

  // ========================================
  // FETCH ALL REGISTERED CUSTOMERS
  // ========================================

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const token = getToken();

      if (!token) {
        throw new Error(
          "Admin token not found. Please login again."
        );
      }

      const response = await fetch(API_URL, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load customers"
        );
      }

      if (!Array.isArray(data.users)) {
        throw new Error(
          "Invalid customer data received from server"
        );
      }

      setUsers(data.users);

    } catch (err) {
      console.error("Fetch Customers Error:", err);
      setError(err.message);
      setUsers([]);

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // ========================================
  // HANDLE FORM INPUT
  // ========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ========================================
  // OPEN EDIT CUSTOMER FORM
  // ========================================

  const handleEditUser = (user) => {
    setEditingUser(user);

    setForm({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
    });

    setError("");
    setShowForm(true);
  };

  // ========================================
  // UPDATE CUSTOMER
  // ========================================

  const handleUpdateUser = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const token = getToken();

      if (!token) {
        throw new Error(
          "Admin token not found. Please login again."
        );
      }

      const response = await fetch(
        `${API_URL}/${editingUser._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to update customer"
        );
      }

      setShowForm(false);
      setEditingUser(null);

      await fetchUsers();

    } catch (err) {
      console.error("Update Customer Error:", err);
      setError(err.message);

    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // DELETE CUSTOMER
  // ========================================

  const handleDeleteUser = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this customer?"
    );

    if (!confirmed) return;

    try {
      setError("");

      const token = getToken();

      if (!token) {
        throw new Error(
          "Admin token not found. Please login again."
        );
      }

      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to delete customer"
        );
      }

      await fetchUsers();

    } catch (err) {
      console.error("Delete Customer Error:", err);
      setError(err.message);
    }
  };

  // ========================================
  // SEARCH CUSTOMERS
  // ========================================

  const filteredUsers = users.filter((user) => {
    const searchValue = search.toLowerCase();

    return (
      user.name?.toLowerCase().includes(searchValue) ||
      user.email?.toLowerCase().includes(searchValue) ||
      user.phone?.includes(search)
    );
  });

  // ========================================
  // CLOSE EDIT FORM
  // ========================================

  const closeForm = () => {
    setShowForm(false);
    setEditingUser(null);

    setForm({
      name: "",
      email: "",
      phone: "",
    });
  };

  // ========================================
  // PAGE
  // ========================================

  return (
    <div className="user-management">

      {/* PAGE HEADER */}

      <div className="user-header">
        <div>
          <p className="user-breadcrumb">
            Admin / Customers
          </p>

          <h1>User Management</h1>

          <p className="user-subtitle">
            Manage your registered customers
          </p>
        </div>
      </div>

      {/* CUSTOMER STATISTICS */}

      <div className="user-stats">
        <div className="user-stat-card">

          <div className="user-stat-icon">
            <Users size={23} />
          </div>

          <div>
            <h2>{users.length}</h2>
            <p>Total Customers</p>
          </div>

        </div>
      </div>

      {/* SEARCH AND REFRESH */}

      <div className="user-toolbar">

        <div className="user-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button
          className="refresh-user-btn"
          onClick={fetchUsers}
          disabled={loading}
        >
          <RefreshCw size={17} />
          {loading ? "Loading..." : "Refresh"}
        </button>

      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="user-error">
          {error}
        </div>
      )}

      {/* CUSTOMER TABLE */}

      <div className="user-table-container">

        {loading ? (
          <div className="user-loading">
            Loading customers...
          </div>
        ) : (

          <table className="user-table">

            <thead>
              <tr>
                <th>Customer</th>
                <th>Email Address</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Joined Date</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {filteredUsers.length > 0 ? (

                filteredUsers.map((user) => (

                  <tr key={user._id}>

                    <td>
                      <div className="customer-name">

                        <div className="customer-avatar">
                          {user.name?.charAt(0).toUpperCase()}
                        </div>

                        <span>{user.name}</span>

                      </div>
                    </td>

                    <td>
                      <span className="customer-info">
                        <Mail size={15} />
                        {user.email}
                      </span>
                    </td>

                    <td>
                      <span className="customer-info">
                        <Phone size={15} />
                        {user.phone || "N/A"}
                      </span>
                    </td>

                    <td>
                      <span className="customer-role">
                        Customer
                      </span>
                    </td>

                    <td>
                      <span className="customer-info">
                        <CalendarDays size={15} />

                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString()
                          : "N/A"}
                      </span>
                    </td>

                    <td>
                      <div className="user-actions">

                        <button
                          className="edit-user-btn"
                          onClick={() => handleEditUser(user)}
                          title="Edit customer"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className="delete-user-btn"
                          onClick={() => handleDeleteUser(user._id)}
                          title="Delete customer"
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>
                    </td>

                  </tr>

                ))

              ) : (

                <tr>
                  <td colSpan="6" className="empty-users">
                    {search
                      ? "No matching customers found"
                      : "No registered customers found"}
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        )}

      </div>

      {/* EDIT CUSTOMER MODAL */}

      {showForm && (

        <div className="user-modal-overlay">

          <div className="user-modal">

            <div className="user-modal-header">

              <div>
                <h2>Edit Customer</h2>

                <p>
                  Update registered customer information
                </p>
              </div>

              <button
                className="close-user-modal"
                onClick={closeForm}
                type="button"
              >
                ×
              </button>

            </div>

            <form onSubmit={handleUpdateUser}>

              <label>Full Name</label>

              <input
                type="text"
                name="name"
                placeholder="Enter full name"
                value={form.name}
                onChange={handleChange}
                required
              />

              <label>Email Address</label>

              <input
                type="email"
                name="email"
                placeholder="Enter email address"
                value={form.email}
                onChange={handleChange}
                required
              />

              <label>Phone Number</label>

              <input
                type="tel"
                name="phone"
                placeholder="Enter phone number"
                value={form.phone}
                onChange={handleChange}
                required
              />

              <div className="user-modal-actions">

                <button
                  type="button"
                  className="cancel-user-btn"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-user-btn"
                  disabled={saving}
                >
                  {saving ? "Updating..." : "Update Customer"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

export default UserManagement;
