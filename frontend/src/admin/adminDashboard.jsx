
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import {
  Music2,
  LayoutDashboard,
  Package,
  Plus,
  Users,
  ShoppingBag,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";

import "../style/admincss/adminDashboard.css";

const API_URL = "http://localhost:5000/api";

function AdminDashboard() {
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ========================================
  // DASHBOARD COUNTS
  // ========================================

  const [totalProducts, setTotalProducts] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalCustomers, setTotalCustomers] = useState(0);

  // Loading states
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingCustomers, setLoadingCustomers] = useState(true);

  // Error states
  const [productsError, setProductsError] = useState(false);
  const [ordersError, setOrdersError] = useState(false);
  const [customersError, setCustomersError] = useState(false);

  // ========================================
  // ADMIN DETAILS
  // ========================================

  let adminData = null;

  try {
    adminData = JSON.parse(
      localStorage.getItem("adminData") || "null"
    );
  } catch {
    adminData = null;
  }

  // ========================================
  // GET ADMIN TOKEN
  // ========================================

  const getAdminToken = () => {
    return (
      localStorage.getItem("adminToken") ||
      localStorage.getItem("rhythm-token")
    );
  };

  // ========================================
  // FETCH TOTAL PRODUCTS
  // ========================================

  useEffect(() => {
    const fetchTotalProducts = async () => {
      try {
        const token = getAdminToken();

        if (!token) {
          throw new Error("Admin login token not found");
        }

        const response = await fetch(
          `${API_URL}/admin/total-products`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch product count"
          );
        }

        if (data.success) {
          setTotalProducts(
            Number(data.totalProducts) || 0
          );
        }
      } catch (error) {
        console.error("Product count error:", error);
        setProductsError(true);
      } finally {
        setLoadingProducts(false);
      }
    };

    fetchTotalProducts();
  }, []);

  // ========================================
  // FETCH TOTAL ORDERS
  // ========================================

  useEffect(() => {
    const fetchTotalOrders = async () => {
      try {
        const token = getAdminToken();

        if (!token) {
          throw new Error("Admin login token not found");
        }

        const response = await fetch(
          `${API_URL}/orders/admin`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch orders"
          );
        }

        const orders = Array.isArray(data.orders)
          ? data.orders
          : Array.isArray(data.data)
          ? data.data
          : [];

        setTotalOrders(orders.length);

      } catch (error) {
        console.error("Order count error:", error);
        setOrdersError(true);
      } finally {
        setLoadingOrders(false);
      }
    };

    fetchTotalOrders();
  }, []);

  // ========================================
  // FETCH TOTAL CUSTOMERS
  // ========================================

  useEffect(() => {
    const fetchTotalCustomers = async () => {
      try {
        const token = getAdminToken();

        if (!token) {
          throw new Error("Admin login token not found");
        }

        // Use the dedicated customer count endpoint
        const response = await fetch(
          `${API_URL}/admin/users/count`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch customer count"
          );
        }

        if (!data.success) {
          throw new Error(
            data.message || "Unable to get customer count"
          );
        }

        // Read the count returned by the backend
        const customerCount =
          data.totalCustomers ??
          data.totalUsers ??
          data.count ??
          0;

        setTotalCustomers(
          Number(customerCount) || 0
        );

      } catch (error) {
        console.error("Customer count error:", error);
        setCustomersError(true);
      } finally {
        setLoadingCustomers(false);
      }
    };

    fetchTotalCustomers();
  }, []);

  // ========================================
  // NAVIGATION
  // ========================================

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminData");
    localStorage.removeItem("rhythm-token");

    navigate("/admin/login", { replace: true });
  };

  const goToAddProducts = () => {
    navigate("/admin/add-products");
  };

  const goToProducts = () => {
    navigate("/admin/products");
  };

  const goToOrders = () => {
    navigate("/admin/orders");
  };

  const goToCustomers = () => {
    navigate("/admin/users");
  };

  // ========================================
  // PAGE
  // ========================================

  return (
    <div className="admin-dashboard">

      {/* MOBILE MENU BUTTON */}

      <button
        className="admin-mobile-menu"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* SIDEBAR */}

      <aside
        className={`admin-sidebar ${
          sidebarOpen ? "admin-sidebar-open" : ""
        }`}
      >

        <div className="admin-sidebar-brand">

          <div className="admin-brand-icon">
            <Music2 size={25} />
          </div>

          <div>
            <h2>RHYTHM</h2>
            <span>ADMIN PANEL</span>
          </div>

        </div>

        <div className="admin-sidebar-section">

          <p className="admin-sidebar-label">MENU</p>

          {/* DASHBOARD */}

          <button
            className="admin-nav-item active"
            onClick={() => navigate("/admin/dashboard")}
          >
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </button>

          {/* PRODUCTS */}

          <button
            className="admin-nav-item"
            onClick={goToProducts}
          >
            <Package size={19} />
            <span>Products</span>
          </button>

          {/* ADD PRODUCT */}

          <button
            className="admin-nav-item"
            onClick={goToAddProducts}
          >
            <Plus size={19} />
            <span>Add Product</span>
          </button>

          {/* ORDERS */}

          <button
            className="admin-nav-item"
            onClick={goToOrders}
          >
            <ShoppingBag size={19} />
            <span>Orders</span>
          </button>

          {/* CUSTOMERS */}

          <button
            className="admin-nav-item"
            onClick={goToCustomers}
          >
            <Users size={19} />
            <span>Customers</span>
          </button>

        </div>

        {/* SIDEBAR BOTTOM */}

        <div className="admin-sidebar-bottom">

          <div className="admin-profile">

            <div className="admin-avatar">
              {adminData?.name
                ? adminData.name.charAt(0).toUpperCase()
                : "A"}
            </div>

            <div className="admin-profile-info">

              <strong>
                {adminData?.name || "Administrator"}
              </strong>

              <span>Admin</span>

            </div>

          </div>

          <button
            className="admin-logout-button"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            Logout
          </button>

        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="admin-main">

        {/* TOPBAR */}

        <header className="admin-topbar">

          <div>
            <p className="admin-breadcrumb">
              Admin / Dashboard
            </p>

            <h1>Dashboard</h1>
          </div>

          <button
            className="admin-view-store"
            onClick={() => navigate("/home")}
          >
            View Store
            <ExternalLink size={16} />
          </button>

        </header>

        {/* WELCOME SECTION */}

        <section className="admin-welcome">

          <div>

            <span className="admin-welcome-tag">
              RHYTHM MANAGEMENT
            </span>

            <h2>
              Welcome back, {adminData?.name || "Admin"}!
            </h2>

            <p>
              Manage your store, products, and inventory
              from one place.
            </p>

          </div>

          <div className="admin-welcome-icon">
            <Music2 size={55} />
          </div>

        </section>

        {/* OVERVIEW CARDS */}

        <section className="admin-stats-grid">

          {/* TOTAL PRODUCTS */}

          <div
            className="admin-stat-card"
            onClick={goToProducts}
            style={{ cursor: "pointer" }}
          >

            <div className="admin-stat-top">

              <span>Total Products</span>

              <div className="admin-stat-icon">
                <Package size={20} />
              </div>

            </div>

            <h3>
              {loadingProducts
                ? "Loading..."
                : productsError
                ? "—"
                : totalProducts}
            </h3>

            <p>Products available in your store</p>

          </div>

          {/* TOTAL ORDERS */}

          <div
            className="admin-stat-card"
            onClick={goToOrders}
            style={{ cursor: "pointer" }}
          >

            <div className="admin-stat-top">

              <span>Total Orders</span>

              <div className="admin-stat-icon">
                <ShoppingBag size={20} />
              </div>

            </div>

            <h3>
              {loadingOrders
                ? "Loading..."
                : ordersError
                ? "—"
                : totalOrders}
            </h3>

            <p>Orders placed in your store</p>

          </div>

          {/* CUSTOMERS */}

          <div
            className="admin-stat-card"
            onClick={goToCustomers}
            style={{ cursor: "pointer" }}
          >

            <div className="admin-stat-top">

              <span>Customers</span>

              <div className="admin-stat-icon">
                <Users size={20} />
              </div>

            </div>

            <h3>
              {loadingCustomers
                ? "Loading..."
                : customersError
                ? "—"
                : totalCustomers}
            </h3>

            <p>Registered customers in your store</p>

          </div>

        </section>

        {/* QUICK ACTIONS */}

        <section className="admin-quick-section">

          <div className="admin-section-heading">

            <div>
              <h2>Quick Actions</h2>
              <p>Choose what you want to do</p>
            </div>

          </div>

          <div className="admin-quick-grid">

            {/* ADD PRODUCT */}

            <button
              className="admin-action-card"
              onClick={goToAddProducts}
            >

              <div className="admin-action-icon">
                <Plus size={24} />
              </div>

              <div>
                <h3>Add New Product</h3>
                <p>Add a new guitar to your store</p>
              </div>

            </button>

            {/* MANAGE PRODUCTS */}

            <button
              className="admin-action-card"
              onClick={goToProducts}
            >

              <div className="admin-action-icon">
                <Package size={24} />
              </div>

              <div>
                <h3>Manage Products</h3>
                <p>View your product collection</p>
              </div>

            </button>

          </div>

        </section>

        {/* FOOTER */}

        <footer className="admin-dashboard-footer">

          <p>© 2026 RHYTHM Admin Panel</p>

          <p>Manage your sound. Manage your style.</p>

        </footer>

      </main>

    </div>
  );
}

export default AdminDashboard;
