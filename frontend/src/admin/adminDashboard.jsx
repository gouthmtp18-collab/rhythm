
import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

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

const API_URL = "http://localhost:5000/api";

function AdminDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ADMIN DETAILS

  let adminData = null;

  try {
    adminData = JSON.parse(
      localStorage.getItem("adminData") || "null"
    );
  } catch {
    adminData = null;
  }

  // DASHBOARD COUNTS

  const [totalProducts, setTotalProducts] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalCustomers, setTotalCustomers] = useState(0);

  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingCustomers, setLoadingCustomers] = useState(true);

  const [productsError, setProductsError] = useState(false);
  const [ordersError, setOrdersError] = useState(false);
  const [customersError, setCustomersError] = useState(false);

  // ADMIN TOKEN

  const getAdminToken = () => {
    return localStorage.getItem("adminToken");
  };

  // NAVIGATION

  const goToDashboard = () => {
    navigate("/admin/dashboard");
    setSidebarOpen(false);
  };

  const goToProducts = () => {
    navigate("/admin/products");
    setSidebarOpen(false);
  };

  const goToAddProducts = () => {
    navigate("/admin/add-products");
    setSidebarOpen(false);
  };

  const goToOrders = () => {
    navigate("/admin/orders");
    setSidebarOpen(false);
  };

  const goToCustomers = () => {
    navigate("/admin/users");
    setSidebarOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminData");

    navigate("/admin-login", { replace: true });
  };

  // FETCH TOTAL PRODUCTS

  useEffect(() => {
    const fetchTotalProducts = async () => {
      try {
        const token = getAdminToken();

        if (!token) {
          throw new Error("Admin token not found");
        }

        const response = await fetch(
          `${API_URL}/admin/total-products`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Failed to fetch products"
          );
        }

        setTotalProducts(
          Number(data.totalProducts) || 0
        );
      } catch (error) {
        console.error("Product count error:", error);
        setProductsError(true);
      } finally {
        setLoadingProducts(false);
      }
    };

    fetchTotalProducts();
  }, []);

  // FETCH TOTAL ORDERS

  useEffect(() => {
    const fetchTotalOrders = async () => {
      try {
        const token = getAdminToken();

        if (!token) {
          throw new Error("Admin token not found");
        }

        const response = await fetch(
          `${API_URL}/orders/admin`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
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

  // FETCH TOTAL CUSTOMERS

  useEffect(() => {
    const fetchTotalCustomers = async () => {
      try {
        const token = getAdminToken();

        if (!token) {
          throw new Error("Admin token not found");
        }

        const response = await fetch(
          `${API_URL}/admin/users/count`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Failed to fetch customers"
          );
        }

        setTotalCustomers(Number(data.count) || 0);
      } catch (error) {
        console.error("Customer count error:", error);
        setCustomersError(true);
      } finally {
        setLoadingCustomers(false);
      }
    };

    fetchTotalCustomers();
  }, []);

  // ACTIVE PAGE

  const isDashboardPage =
    location.pathname === "/admin/dashboard";

  const isProductsPage =
    location.pathname === "/admin/products";

  const isAddProductsPage =
    location.pathname === "/admin/add-products";

  const isOrdersPage =
    location.pathname === "/admin/orders";

  const isCustomersPage =
    location.pathname === "/admin/users";

  // PAGE

  const navBtnClass = (active) =>
    `mb-1.5 flex w-full items-center gap-3 rounded-lg px-3.5 py-3 text-left text-sm transition cursor-pointer ${
      active
        ? "bg-[#ff5145]/12 text-[#ff6257] font-semibold"
        : "text-zinc-400 hover:bg-[#222225] hover:text-white"
    }`;

  return (
    <div className="flex min-h-screen bg-[#0b0b0d] text-zinc-100">
      {/* MOBILE MENU BUTTON */}
      <button
        type="button"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle admin sidebar"
        className="fixed top-4 right-4 z-50 flex h-10 w-10 items-center justify-center rounded-lg border border-[#303036] bg-[#141416] text-white lg:hidden cursor-pointer"
      >
        {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* SIDEBAR */}
      <aside
        className={`${
          sidebarOpen ? "flex fixed inset-y-0 left-0 z-40" : "hidden lg:flex"
        } w-[250px] shrink-0 flex-col justify-between border-r border-[#29292d] bg-[#141416] px-[18px] py-6`}
      >
        <div>
          {/* BRAND */}
          <div className="flex items-center gap-3 border-b border-[#29292d] px-2 pb-7">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ff5145] text-white">
              <Music2 size={25} />
            </div>

            <div>
              <h2 className="text-xl font-bold tracking-[2px] text-white leading-none">
                RHYTHM
              </h2>
              <span className="mt-1.5 block text-[9px] tracking-[2px] text-zinc-500">
                ADMIN PANEL
              </span>
            </div>
          </div>

          {/* MENU */}
          <div className="mt-7">
            <p className="mx-3 mb-3.5 text-[11px] tracking-[1.5px] text-zinc-500">
              MENU
            </p>

            <button
              type="button"
              className={navBtnClass(isDashboardPage)}
              onClick={goToDashboard}
            >
              <LayoutDashboard size={19} />
              <span>Dashboard</span>
            </button>

            <button
              type="button"
              className={navBtnClass(isProductsPage)}
              onClick={goToProducts}
            >
              <Package size={19} />
              <span>Products</span>
            </button>

            <button
              type="button"
              className={navBtnClass(isAddProductsPage)}
              onClick={goToAddProducts}
            >
              <Plus size={19} />
              <span>Add Product</span>
            </button>

            <button
              type="button"
              className={navBtnClass(isOrdersPage)}
              onClick={goToOrders}
            >
              <ShoppingBag size={19} />
              <span>Orders</span>
            </button>

            <button
              type="button"
              className={navBtnClass(isCustomersPage)}
              onClick={goToCustomers}
            >
              <Users size={19} />
              <span>Customers</span>
            </button>
          </div>
        </div>

        {/* SIDEBAR BOTTOM */}
        <div className="border-t border-[#29292d] pt-5">
          <div className="mb-4 flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ff5145]/15 text-sm font-bold text-[#ff5145]">
              {adminData?.name
                ? adminData.name.charAt(0).toUpperCase()
                : "A"}
            </div>

            <div className="min-w-0">
              <strong className="block truncate text-sm text-white">
                {adminData?.name || "Administrator"}
              </strong>
              <span className="text-xs text-zinc-500">Admin</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#323238] bg-[#1e1e22] px-3 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-[#ff5145] hover:text-[#ff6257] cursor-pointer"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10 flex flex-col">
        {/* TOPBAR */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#242429] pb-6">
          <div>
            <p className="text-xs font-medium tracking-wider text-zinc-500 uppercase">
              Admin / Dashboard
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-white">
              Dashboard
            </h1>
          </div>

          <button
            type="button"
            onClick={() => navigate("/home")}
            className="inline-flex items-center gap-2 rounded-lg border border-[#34343c] bg-[#18181c] px-4 py-2.5 text-sm font-medium text-white transition hover:border-[#ff5145] hover:text-[#ff6257] cursor-pointer"
          >
            View Store
            <ExternalLink size={16} />
          </button>
        </header>

        {/* WELCOME SECTION */}
        <section className="mb-8 flex items-center justify-between gap-6 rounded-2xl border border-[#2a2a30] bg-gradient-to-r from-[#18181c] to-[#1f1719] p-6 sm:p-8">
          <div>
            <span className="inline-block rounded-full bg-[#ff5145]/15 px-3 py-1 text-[11px] font-semibold tracking-wider text-[#ff6257]">
              RHYTHM MANAGEMENT
            </span>

            <h2 className="mt-3 text-xl sm:text-2xl font-bold text-white">
              Welcome back, {adminData?.name || "Admin"}!
            </h2>

            <p className="mt-1.5 text-sm text-zinc-400">
              Manage your store, products, and inventory from one place.
            </p>
          </div>

          <div className="hidden sm:flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[#ff5145]/12 text-[#ff5145]">
            <Music2 size={46} />
          </div>
        </section>

        {/* OVERVIEW CARDS */}
        <section className="mb-9 grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* TOTAL PRODUCTS */}
          <div
            onClick={goToProducts}
            className="cursor-pointer rounded-2xl border border-[#29292f] bg-[#16161a] p-6 transition hover:border-[#ff5145]/60"
          >
            <div className="flex items-center justify-between text-sm text-zinc-400">
              <span>Total Products</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff5145]/12 text-[#ff5145]">
                <Package size={20} />
              </div>
            </div>

            <h3 className="mt-4 text-3xl font-bold text-white">
              {loadingProducts
                ? "Loading..."
                : productsError
                ? "—"
                : totalProducts}
            </h3>

            <p className="mt-2 text-xs text-zinc-500">
              Products available in your store
            </p>
          </div>

          {/* TOTAL ORDERS */}
          <div
            onClick={goToOrders}
            className="cursor-pointer rounded-2xl border border-[#29292f] bg-[#16161a] p-6 transition hover:border-[#ff5145]/60"
          >
            <div className="flex items-center justify-between text-sm text-zinc-400">
              <span>Total Orders</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff5145]/12 text-[#ff5145]">
                <ShoppingBag size={20} />
              </div>
            </div>

            <h3 className="mt-4 text-3xl font-bold text-white">
              {loadingOrders
                ? "Loading..."
                : ordersError
                ? "—"
                : totalOrders}
            </h3>

            <p className="mt-2 text-xs text-zinc-500">
              Orders placed in your store
            </p>
          </div>

          {/* CUSTOMERS */}
          <div
            onClick={goToCustomers}
            className="cursor-pointer rounded-2xl border border-[#29292f] bg-[#16161a] p-6 transition hover:border-[#ff5145]/60"
          >
            <div className="flex items-center justify-between text-sm text-zinc-400">
              <span>Customers</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff5145]/12 text-[#ff5145]">
                <Users size={20} />
              </div>
            </div>

            <h3 className="mt-4 text-3xl font-bold text-white">
              {loadingCustomers
                ? "Loading..."
                : customersError
                ? "—"
                : totalCustomers}
            </h3>

            <p className="mt-2 text-xs text-zinc-500">
              Registered customers in your store
            </p>
          </div>
        </section>

        {/* QUICK ACTIONS */}
        <section className="mb-10">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-white">Quick Actions</h2>
            <p className="mt-1 text-sm text-zinc-400">
              Choose what you want to do
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* ADD PRODUCT */}
            <button
              type="button"
              onClick={goToAddProducts}
              className="flex items-center gap-4 rounded-2xl border border-[#29292f] bg-[#16161a] p-5 text-left transition hover:border-[#ff5145] cursor-pointer"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#ff5145]/15 text-[#ff5145]">
                <Plus size={24} />
              </div>

              <div>
                <h3 className="text-base font-semibold text-white">
                  Add New Product
                </h3>
                <p className="mt-1 text-xs text-zinc-400">
                  Add a new instrument to your store
                </p>
              </div>
            </button>

            {/* MANAGE PRODUCTS */}
            <button
              type="button"
              onClick={goToProducts}
              className="flex items-center gap-4 rounded-2xl border border-[#29292f] bg-[#16161a] p-5 text-left transition hover:border-[#ff5145] cursor-pointer"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#ff5145]/15 text-[#ff5145]">
                <Package size={24} />
              </div>

              <div>
                <h3 className="text-base font-semibold text-white">
                  Manage Products
                </h3>
                <p className="mt-1 text-xs text-zinc-400">
                  View your product collection
                </p>
              </div>
            </button>

            {/* MANAGE ORDERS */}
            <button
              type="button"
              onClick={goToOrders}
              className="flex items-center gap-4 rounded-2xl border border-[#29292f] bg-[#16161a] p-5 text-left transition hover:border-[#ff5145] cursor-pointer"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#ff5145]/15 text-[#ff5145]">
                <ShoppingBag size={24} />
              </div>

              <div>
                <h3 className="text-base font-semibold text-white">
                  Manage Orders
                </h3>
                <p className="mt-1 text-xs text-zinc-400">
                  View and update customer orders
                </p>
              </div>
            </button>

            {/* MANAGE CUSTOMERS */}
            <button
              type="button"
              onClick={goToCustomers}
              className="flex items-center gap-4 rounded-2xl border border-[#29292f] bg-[#16161a] p-5 text-left transition hover:border-[#ff5145] cursor-pointer"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#ff5145]/15 text-[#ff5145]">
                <Users size={24} />
              </div>

              <div>
                <h3 className="text-base font-semibold text-white">
                  Manage Customers
                </h3>
                <p className="mt-1 text-xs text-zinc-400">
                  View registered customers
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#242429] pt-5 text-xs text-zinc-500">
          <p>© 2026 RHYTHM Admin Panel</p>
          <p>Manage your sound. Manage your style.</p>
        </footer>
      </main>
    </div>
  );
}

export default AdminDashboard;
