
import { useEffect, useState } from "react";

import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Users,
  X,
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

  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });

  // GET JWT TOKEN
  const getToken = () => {
    return localStorage.getItem("token");
  };

  // FETCH ALL USERS
  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const token = getToken();

      if (!token) {
        throw new Error("Please login again.");
      }

      const response = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load users");
      }

      setUsers(data.users || []);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // HANDLE INPUT CHANGE
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // OPEN ADD USER FORM
  const handleAddUser = () => {
    setEditingUser(null);

    setForm({
      name: "",
      email: "",
      phone: "",
      password: "",
    });

    setError("");
    setShowForm(true);
  };

  // OPEN EDIT USER FORM
  const handleEditUser = (user) => {
    setEditingUser(user);

    setForm({
      name: user.name,
      email: user.email,
      phone: user.phone,
      password: "",
    });

    setError("");
    setShowForm(true);
  };

  // CREATE OR UPDATE USER
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setError("");

      const token = getToken();

      if (!token) {
        throw new Error("Please login again.");
      }

      const url = editingUser
        ? `${API_URL}/${editingUser._id}`
        : API_URL;

      const method = editingUser ? "PUT" : "POST";

      const body = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      };

      if (!editingUser) {
        body.password = form.password;
      }

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Operation failed");
      }

      setShowForm(false);
      setEditingUser(null);

      await fetchUsers();

    } catch (err) {
      setError(err.message);
    }
  };

  // DELETE USER
  const handleDeleteUser = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this customer?"
    );

    if (!confirmed) return;

    try {
      setError("");

      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${getToken()}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete user");
      }

      await fetchUsers();

    } catch (err) {
      setError(err.message);
    }
  };

  // SEARCH USERS
  const filteredUsers = users.filter((user) => {
    const searchValue = search.toLowerCase();

    return (
      user.name?.toLowerCase().includes(searchValue) ||
      user.email?.toLowerCase().includes(searchValue) ||
      user.phone?.includes(search)
    );
  });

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

        <button
          className="add-user-btn"
          onClick={handleAddUser}
        >
          <Plus size={19} />
          Add User
        </button>
      </div>

      {/* STATISTICS */}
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
          Refresh
        </button>

      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="user-error">
          {error}
        </div>
      )}

      {/* USER TABLE */}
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
                        {user.phone}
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
                    No customers found
                  </td>
                </tr>

              )}

            </tbody>

          </table>
        )}

      </div>

      {/* USER FORM MODAL */}
      {showForm && (

        <div className="user-modal-overlay">

          <div className="user-modal">

            <div className="user-modal-header">

              <div>
                <h2>
                  {editingUser ? "Edit Customer" : "Create New Customer"}
                </h2>

                <p>
                  {editingUser
                    ? "Update customer information"
                    : "Add a new customer to your store"}
                </p>
              </div>

              <button
                className="close-user-modal"
                onClick={() => setShowForm(false)}
              >
                <X size={21} />
              </button>

            </div>

            <form onSubmit={handleSubmit}>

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

              {!editingUser && (
                <>
                  <label>Password</label>

                  <input
                    type="password"
                    name="password"
                    placeholder="Minimum 6 characters"
                    value={form.password}
                    onChange={handleChange}
                    minLength={6}
                    required
                  />
                </>
              )}

              <div className="user-modal-actions">

                <button
                  type="button"
                  className="cancel-user-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-user-btn"
                >
                  {editingUser ? "Update Customer" : "Create Customer"}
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
