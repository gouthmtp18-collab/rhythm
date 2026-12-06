
import { useCallback, useEffect, useState } from "react";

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

  // GET ADMIN JWT TOKEN

  const getToken = () => {
    return localStorage.getItem("adminToken");
  };

  // FETCH ALL REGISTERED CUSTOMERS

  const fetchUsers = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // HANDLE FORM INPUT

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // OPEN EDIT CUSTOMER FORM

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

  // UPDATE CUSTOMER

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

  // DELETE CUSTOMER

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

  // SEARCH CUSTOMERS

  const filteredUsers = users.filter((user) => {
    const searchValue = search.toLowerCase();

    return (
      user.name?.toLowerCase().includes(searchValue) ||
      user.email?.toLowerCase().includes(searchValue) ||
      user.phone?.includes(search)
    );
  });

  // CLOSE EDIT FORM

  const closeForm = () => {
    setShowForm(false);
    setEditingUser(null);

    setForm({
      name: "",
      email: "",
      phone: "",
    });
  };

  // PAGE

  return (
    <div className="min-h-screen bg-[#0d0d0f] p-4 sm:p-7 lg:p-9 text-zinc-100">
      {/* PAGE HEADER */}
      <div className="mb-7">
        <p className="text-xs font-semibold tracking-[2px] text-[#ff5145] uppercase">
          Admin / Customers
        </p>

        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-white">
          User Management
        </h1>

        <p className="mt-1 text-sm text-zinc-400">
          Manage your registered customers
        </p>
      </div>

      {/* CUSTOMER STATISTICS */}
      <div className="mb-7">
        <div className="flex w-full sm:w-fit min-w-[220px] items-center gap-4 rounded-xl border border-[#29292f] bg-[#17171a] p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#ff5145]/12 text-[#ff5145]">
            <Users size={23} />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-white leading-none">
              {users.length}
            </h2>
            <p className="mt-1 text-xs text-zinc-400">Total Customers</p>
          </div>
        </div>
      </div>

      {/* SEARCH AND REFRESH */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 min-w-[240px] max-w-md items-center gap-2.5 rounded-lg border border-[#32323a] bg-[#17171a] px-3.5 py-2.5 text-zinc-400 focus-within:border-[#ff5145]">
          <Search size={19} className="shrink-0" />

          <input
            type="text"
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
          />
        </div>

        <button
          onClick={fetchUsers}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-[#34343c] bg-[#1c1c20] px-4 py-2.5 text-sm text-white transition hover:border-[#ff5145] disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw size={17} />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* CUSTOMER TABLE */}
      <div className="overflow-x-auto rounded-2xl border border-[#29292f] bg-[#17171a]">
        {loading ? (
          <div className="p-10 text-center text-sm text-zinc-400">
            Loading customers...
          </div>
        ) : (
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#2e2e35] bg-[#1d1d22] text-xs uppercase text-zinc-400">
                <th className="py-4 px-4">Customer</th>
                <th className="py-4 px-4">Email Address</th>
                <th className="py-4 px-4">Phone</th>
                <th className="py-4 px-4">Role</th>
                <th className="py-4 px-4">Joined Date</th>
                <th className="py-4 px-4">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user) => (
                  <tr
                    key={user._id}
                    className="border-b border-[#27272d] last:border-b-0 transition hover:bg-[#1f1f24]"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ff5145]/15 text-sm font-bold text-[#ff5145]">
                          {user.name?.charAt(0).toUpperCase()}
                        </div>

                        <span className="font-medium text-white">
                          {user.name}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-zinc-300">
                      <span className="inline-flex items-center gap-2">
                        <Mail size={15} className="text-zinc-500" />
                        {user.email}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-zinc-300">
                      <span className="inline-flex items-center gap-2">
                        <Phone size={15} className="text-zinc-500" />
                        {user.phone || "N/A"}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="inline-block rounded-full bg-[#ff5145]/12 px-2.5 py-1 text-xs font-semibold text-[#ff6257]">
                        Customer
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-zinc-400">
                      <span className="inline-flex items-center gap-2">
                        <CalendarDays size={15} className="text-zinc-500" />

                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString()
                          : "N/A"}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEditUser(user)}
                          title="Edit customer"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#3a3a42] bg-[#25252b] text-zinc-200 transition hover:border-[#ff5145] hover:text-white cursor-pointer"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleDeleteUser(user._id)}
                          title="Delete customer"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 transition hover:bg-red-600 hover:text-white cursor-pointer"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="6"
                    className="py-10 text-center text-sm text-zinc-500"
                  >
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#32323a] bg-[#18181c] p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between gap-4 border-b border-[#2c2c33] pb-4">
              <div>
                <h2 className="text-xl font-bold text-white">Edit Customer</h2>
                <p className="mt-1 text-xs text-zinc-400">
                  Update registered customer information
                </p>
              </div>

              <button
                onClick={closeForm}
                type="button"
                className="text-2xl leading-none text-zinc-400 hover:text-white cursor-pointer"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleUpdateUser} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-200">
                  Full Name
                </label>

                <input
                  type="text"
                  name="name"
                  placeholder="Enter full name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-[#35353d] bg-[#101013] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#ff5145]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-200">
                  Email Address
                </label>

                <input
                  type="email"
                  name="email"
                  placeholder="Enter email address"
                  value={form.email}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-[#35353d] bg-[#101013] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#ff5145]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-200">
                  Phone Number
                </label>

                <input
                  type="tel"
                  name="phone"
                  placeholder="Enter phone number"
                  value={form.phone}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-[#35353d] bg-[#101013] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#ff5145]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-lg border border-[#383842] bg-[#25252b] px-4 py-2.5 text-sm text-white hover:bg-[#32323a] cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#ff5145] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#e94338] disabled:opacity-60 cursor-pointer"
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
