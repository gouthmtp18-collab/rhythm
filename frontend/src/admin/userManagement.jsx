
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { parseJsonResponse } from "../context/apiHelper";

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
  const navigate = useNavigate();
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

      const data = await parseJsonResponse(response);

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminData");
        navigate("/admin-login", { replace: true });
        return;
      }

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
  }, [navigate]);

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

    if (!form.name.trim() || !form.email.trim()) {
      setError("Name and email cannot be empty.");
      return;
    }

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

      const data = await parseJsonResponse(response);

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminData");
        navigate("/admin-login", { replace: true });
        return;
      }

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

      const data = await parseJsonResponse(response);

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminData");
        navigate("/admin-login", { replace: true });
        return;
      }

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
    <div className="p-[30px] max-[700px]:p-[18px] min-h-screen text-[#fff]">

      {/* PAGE HEADER */}

      <div className="flex max-[700px]:flex-col justify-between items-center max-[700px]:items-start max-[700px]:gap-[18px] mb-[35px]">
        <div>
          <p className="text-[#888] text-[14px] mb-[12px]">
            Admin / Customers
          </p>

          <h1 className="text-[32px] m-0 mb-[10px] font-bold">User Management</h1>

          <p className="text-[#999] text-[15px]">
            Manage your registered customers
          </p>
        </div>
      </div>

      {/* CUSTOMER STATISTICS */}

      <div className="mb-[28px]">
        <div className="flex items-center gap-[18px] w-[260px] max-[700px]:w-auto p-[22px] bg-[#181818] border border-[#303030] rounded-[13px]">

          <div className="flex items-center justify-center w-[52px] h-[52px] bg-[#302020] text-[#ff514b] rounded-[11px]">
            <Users size={23} />
          </div>

          <div>
            <h2 className="m-0 text-[27px] font-bold">{users.length}</h2>
            <p className="mt-[6px] mb-0 text-[#999]">Total Customers</p>
          </div>

        </div>
      </div>

      {/* SEARCH AND REFRESH */}

      <div className="flex max-[700px]:flex-col justify-between gap-[15px] mb-[22px]">

        <div className="flex items-center gap-[11px] w-[420px] max-[700px]:w-auto py-[13px] px-[16px] bg-[#181818] border border-[#333] rounded-[9px] text-[#888]">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent border-none outline-none text-white text-[14px] placeholder:text-[#777]"
          />
        </div>

        <button
          className="flex items-center gap-[8px] bg-[#222] border border-[#333] text-white py-[11px] px-[17px] rounded-[8px] cursor-pointer"
          onClick={fetchUsers}
          disabled={loading}
        >
          <RefreshCw size={17} />
          {loading ? "Loading..." : "Refresh"}
        </button>

      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="bg-[#351d1d] text-[#ff7777] border border-[#713333] py-[13px] px-[16px] rounded-[8px] mb-[18px]">
          {error}
        </div>
      )}

      {/* CUSTOMER TABLE */}

      <div className="w-full overflow-x-auto bg-[#181818] border border-[#303030] rounded-[13px]">

        {loading ? (
          <div className="p-[35px] text-center text-[#888]">
            Loading customers...
          </div>
        ) : (

          <table className="w-full border-collapse text-left min-w-[850px]">

            <thead>
              <tr>
                <th className="text-[#999] text-[13px] font-medium p-[19px] border-b border-[#303030] whitespace-nowrap">Customer</th>
                <th className="text-[#999] text-[13px] font-medium p-[19px] border-b border-[#303030] whitespace-nowrap">Email Address</th>
                <th className="text-[#999] text-[13px] font-medium p-[19px] border-b border-[#303030] whitespace-nowrap">Phone</th>
                <th className="text-[#999] text-[13px] font-medium p-[19px] border-b border-[#303030] whitespace-nowrap">Role</th>
                <th className="text-[#999] text-[13px] font-medium p-[19px] border-b border-[#303030] whitespace-nowrap">Joined Date</th>
                <th className="text-[#999] text-[13px] font-medium p-[19px] border-b border-[#303030] whitespace-nowrap">Actions</th>
              </tr>
            </thead>

            <tbody>

              {filteredUsers.length > 0 ? (

                filteredUsers.map((user) => (

                  <tr key={user._id} className="hover:bg-[#202020] group">

                    <td className="py-[17px] px-[19px] text-[14px] border-b border-[#292929] group-last:border-b-0 text-[#ddd] whitespace-nowrap">
                      <div className="flex items-center gap-[12px] font-medium">

                        <div className="w-[37px] h-[37px] flex justify-center items-center bg-[#39201f] text-[#ff625a] rounded-full font-semibold text-[15px]">
                          {user.name?.charAt(0).toUpperCase()}
                        </div>

                        <span>{user.name}</span>

                      </div>
                    </td>

                    <td className="py-[17px] px-[19px] text-[14px] border-b border-[#292929] group-last:border-b-0 text-[#ddd] whitespace-nowrap">
                      <span className="flex items-center gap-[8px] text-[#aaa]">
                        <Mail size={15} />
                        {user.email}
                      </span>
                    </td>

                    <td className="py-[17px] px-[19px] text-[14px] border-b border-[#292929] group-last:border-b-0 text-[#ddd] whitespace-nowrap">
                      <span className="flex items-center gap-[8px] text-[#aaa]">
                        <Phone size={15} />
                        {user.phone || "N/A"}
                      </span>
                    </td>

                    <td className="py-[17px] px-[19px] text-[14px] border-b border-[#292929] group-last:border-b-0 text-[#ddd] whitespace-nowrap">
                      <span className="bg-[#30201f] text-[#ff625a] py-[6px] px-[12px] rounded-[20px] text-[12px]">
                        Customer
                      </span>
                    </td>

                    <td className="py-[17px] px-[19px] text-[14px] border-b border-[#292929] group-last:border-b-0 text-[#ddd] whitespace-nowrap">
                      <span className="flex items-center gap-[8px] text-[#aaa]">
                        <CalendarDays size={15} />

                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString()
                          : "N/A"}
                      </span>
                    </td>

                    <td className="py-[17px] px-[19px] text-[14px] border-b border-[#292929] group-last:border-b-0 text-[#ddd] whitespace-nowrap">
                      <div className="flex gap-[9px]">

                        <button
                          className="flex justify-center items-center p-[9px] bg-[#292929] border-none rounded-[7px] text-[#ff625a] cursor-pointer transition-all duration-200 hover:bg-[#39201f]"
                          onClick={() => handleEditUser(user)}
                          title="Edit customer"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className="flex justify-center items-center p-[9px] bg-[#292929] border-none rounded-[7px] text-[#ff514b] cursor-pointer transition-all duration-200 hover:bg-[#421d1d]"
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
                  <td colSpan="6" className="p-[35px] text-center text-[#888]">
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

        <div className="fixed inset-0 z-[1000] flex justify-center items-center bg-[rgba(0,0,0,0.78)] p-[15px]">

          <div className="w-[450px] max-w-full max-h-[90vh] overflow-y-auto bg-[#191919] border border-[#333] rounded-[15px] p-[27px]">

            <div className="flex justify-between items-start mb-[24px]">

              <div>
                <h2 className="m-0 mb-[8px] text-[21px] font-bold">Edit Customer</h2>

                <p className="text-[#888] text-[13px] m-0">
                  Update registered customer information
                </p>
              </div>

              <button
                className="flex bg-transparent border-none text-[#999] cursor-pointer"
                onClick={closeForm}
                type="button"
              >
                ×
              </button>

            </div>

            <form onSubmit={handleUpdateUser} className="flex flex-col gap-[12px]">

              <label className="text-[13px] text-[#aaa]">Full Name</label>

              <input
                type="text"
                name="name"
                placeholder="Enter full name"
                value={form.name}
                onChange={handleChange}
                required
                className="p-[13px] bg-[#252525] border border-[#393939] rounded-[8px] outline-none text-white text-[14px] focus:border-[#ff514b]"
              />

              <label className="text-[13px] text-[#aaa]">Email Address</label>

              <input
                type="email"
                name="email"
                placeholder="Enter email address"
                value={form.email}
                onChange={handleChange}
                required
                className="p-[13px] bg-[#252525] border border-[#393939] rounded-[8px] outline-none text-white text-[14px] focus:border-[#ff514b]"
              />

              <label className="text-[13px] text-[#aaa]">Phone Number</label>

              <input
                type="tel"
                name="phone"
                placeholder="Enter phone number"
                value={form.phone}
                onChange={handleChange}
                required
                className="p-[13px] bg-[#252525] border border-[#393939] rounded-[8px] outline-none text-white text-[14px] focus:border-[#ff514b]"
              />

              <div className="flex justify-end gap-[12px] mt-[18px]">

                <button
                  type="button"
                  className="py-[12px] px-[17px] border-none rounded-[8px] cursor-pointer text-[13px] bg-[#333] text-white"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="py-[12px] px-[17px] border-none rounded-[8px] cursor-pointer text-[13px] bg-[#ff514b] text-white hover:bg-[#e9423c]"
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
