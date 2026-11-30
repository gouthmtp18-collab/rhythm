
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

function AdminDashboard() {
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Store total product count
  const [totalProducts, setTotalProducts] = useState(0);
  const [loadingProducts, setLoadingProducts] = useState(true);

  // Get admin details from localStorage
  let adminData = null;

  try {
    adminData = JSON.parse(
      localStorage.getItem("adminData") || "null"
    );
  } catch {
    adminData = null;
  }

  // Fetch total products from backend
  useEffect(() => {
    const fetchTotalProducts = async () => {
      try {
        const token = localStorage.getItem("adminToken");

        const response = await fetch(
          "http://localhost:5000/api/admin/total-products",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (response.ok && data.success) {
          setTotalProducts(data.totalProducts);
        } else {
          console.error("Failed to fetch product count:", data.message);
        }
      } catch (error) {
        console.error("Error fetching product count:", error);
      } finally {
        setLoadingProducts(false);
      }
    };

    fetchTotalProducts();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminData");

    navigate("/admin/login", { replace: true });
  };

  const goToAddProducts = () => {
    navigate("/admin/add-products");
  };

  const goToProducts = () => {
    navigate("/admin/products");
  };

  return (
    <div className="admin-dashboard">
      {/* Mobile menu button */}
      <button
        className="admin-mobile-menu"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Sidebar */}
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

          <button className="admin-nav-item active">
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </button>

          <button className="admin-nav-item" onClick={goToProducts}>
            <Package size={19} />
            <span>Products</span>
          </button>

          <button
            className="admin-nav-item"
            onClick={goToAddProducts}
          >
            <Plus size={19} />
            <span>Add Product</span>
          </button>

          <button className="admin-nav-item">
            <ShoppingBag size={19} />
            <span>Orders</span>
            <span className="admin-coming-soon">Soon</span>
          </button>

          <button className="admin-nav-item">
            <Users size={19} />
            <span>Customers</span>
            <span className="admin-coming-soon">Soon</span>
          </button>
        </div>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar">
              {adminData?.name
                ? adminData.name.charAt(0).toUpperCase()
                : "A"}
            </div>

            <div className="admin-profile-info">
              <strong>{adminData?.name || "Administrator"}</strong>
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

      {/* Main content */}
      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <p className="admin-breadcrumb">Admin / Dashboard</p>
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

        {/* Overview cards */}
        <section className="admin-stats-grid">
          {/* Total Products */}
          <div className="admin-stat-card">
            <div className="admin-stat-top">
              <span>Total Products</span>

              <div className="admin-stat-icon">
                <Package size={20} />
              </div>
            </div>

            <h3>
              {loadingProducts ? "Loading..." : totalProducts}
            </h3>

            <p>Products available in your store</p>
          </div>

          {/* Orders */}
          <div className="admin-stat-card">
            <div className="admin-stat-top">
              <span>Orders</span>

              <div className="admin-stat-icon">
                <ShoppingBag size={20} />
              </div>
            </div>

            <h3>Coming soon</h3>
            <p>Order management will be added</p>
          </div>

          {/* Customers */}
          <div className="admin-stat-card">
            <div className="admin-stat-top">
              <span>Customers</span>

              <div className="admin-stat-icon">
                <Users size={20} />
              </div>
            </div>

            <h3>Coming soon</h3>
            <p>Customer management will be added</p>
          </div>
        </section>

        {/* Quick actions */}
        <section className="admin-quick-section">
          <div className="admin-section-heading">
            <div>
              <h2>Quick Actions</h2>
              <p>Choose what you want to do</p>
            </div>
          </div>

          <div className="admin-quick-grid">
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

        <footer className="admin-dashboard-footer">
          <p>© 2026 RHYTHM Admin Panel</p>
          <p>Manage your sound. Manage your style.</p>
        </footer>
      </main>
    </div>
  );
}

export default AdminDashboard;
