
import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { parseJsonResponse } from "../context/apiHelper";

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
  RotateCcw,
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

  const goToReturns = () => {
    navigate("/admin/returns");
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

        const data = await parseJsonResponse(response);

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

        const data = await parseJsonResponse(response);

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

        const data = await parseJsonResponse(response);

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

  const isReturnsPage =
    location.pathname.startsWith("/admin/returns");

  const isCustomersPage =
    location.pathname === "/admin/users";

  // PAGE

  const navItemClass = (active) =>
    `w-full flex items-center gap-[13px] py-[13px] px-[14px] mb-[7px] border-none rounded-[8px] text-[14px] text-left cursor-pointer transition-all duration-200 ${
      active
        ? "bg-[rgba(255,81,69,0.12)] text-[#ff6257]"
        : "bg-transparent text-[#aaa] hover:bg-[#222225] hover:text-white"
    }`;

  return (
    <div className="flex min-h-screen bg-[#0b0b0d] text-[#f5f5f5] font-[Arial,sans-serif]">

      {/* MOBILE MENU BUTTON */}

      <button
        type="button"
        className="hidden max-[700px]:flex fixed top-[15px] left-[15px] z-[1100] w-[42px] h-[42px] items-center justify-center bg-[#222225] border border-[#333] rounded-[8px] text-white cursor-pointer"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* SIDEBAR */}

      <aside
        className={`w-[250px] max-[1000px]:w-[220px] max-[700px]:w-[250px] min-h-screen max-[700px]:h-screen py-[25px] px-[18px] box-border flex flex-col bg-[#141416] border-r border-[#29292d] max-[700px]:fixed max-[700px]:top-0 max-[700px]:z-[1000] max-[700px]:transition-[left] max-[700px]:duration-250 ${
          sidebarOpen ? "max-[700px]:left-0" : "max-[700px]:-left-[260px]"
        }`}
      >

        {/* BRAND */}

        <div className="flex items-center gap-[12px] pt-[5px] px-[8px] pb-[30px] border-b border-[#29292d]">
          <div className="w-[43px] h-[43px] flex items-center justify-center bg-[#ff5145] rounded-[11px]">
            <Music2 size={25} />
          </div>

          <div>
            <h2 className="m-0 text-[20px] tracking-[2px] font-bold">RHYTHM</h2>
            <span className="block mt-[5px] text-[#777] text-[9px] tracking-[2px]">ADMIN PANEL</span>
          </div>
        </div>

        {/* MENU */}

        <div className="mt-[30px]">

          <p className="mx-[12px] mb-[15px] mt-0 text-[#777] text-[11px] tracking-[1.5px]">MENU</p>

          <button
            type="button"
            className={navItemClass(isDashboardPage)}
            onClick={goToDashboard}
          >
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            className={navItemClass(isProductsPage)}
            onClick={goToProducts}
          >
            <Package size={19} />
            <span>Products</span>
          </button>

          <button
            type="button"
            className={navItemClass(isAddProductsPage)}
            onClick={goToAddProducts}
          >
            <Plus size={19} />
            <span>Add Product</span>
          </button>

          <button
            type="button"
            className={navItemClass(isOrdersPage)}
            onClick={goToOrders}
          >
            <ShoppingBag size={19} />
            <span>Orders</span>
          </button>

          <button
            type="button"
            className={navItemClass(isReturnsPage)}
            onClick={goToReturns}
          >
            <RotateCcw size={19} />
            <span>Returns &amp; Refunds</span>
          </button>

          <button
            type="button"
            className={navItemClass(isCustomersPage)}
            onClick={goToCustomers}
          >
            <Users size={19} />
            <span>Customers</span>
          </button>

        </div>

        {/* SIDEBAR BOTTOM */}

        <div className="mt-auto pt-[25px] border-t border-[#29292d]">

          <div className="flex items-center gap-[12px] px-[5px] pb-[20px]">

            <div className="w-[38px] h-[38px] flex items-center justify-center bg-[#ff5145] rounded-full font-bold">
              {adminData?.name
                ? adminData.name.charAt(0).toUpperCase()
                : "A"}
            </div>

            <div>
              <strong className="block text-[13px]">
                {adminData?.name || "Administrator"}
              </strong>

              <span className="block mt-[5px] text-[#888] text-[11px]">Admin</span>
            </div>

          </div>

          <button
            type="button"
            className="w-full flex items-center gap-[12px] p-[12px] bg-transparent border border-[#333] rounded-[8px] text-[#bbb] cursor-pointer hover:text-[#ff6257] hover:border-[#ff5145]"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            Logout
          </button>

        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="flex-1 min-w-0 p-[35px] max-[1000px]:p-[25px] max-[700px]:w-full max-[700px]:pt-[75px] max-[700px]:px-[18px] max-[700px]:pb-[25px]">

        {/* TOPBAR */}

        <header className="flex items-center max-[700px]:items-start justify-between gap-[20px] mb-[30px]">

          <div>
            <p className="m-0 mb-[10px] text-[#888] text-[12px]">
              Admin / Dashboard
            </p>

            <h1 className="m-0 text-[30px] max-[700px]:text-[25px] font-bold">Dashboard</h1>
          </div>

          <button
            type="button"
            className="flex items-center gap-[9px] py-[11px] px-[16px] max-[700px]:p-[10px] max-[700px]:text-[12px] bg-[#1b1b1e] border border-[#333] rounded-[8px] text-[#ddd] cursor-pointer hover:border-[#ff5145]"
            onClick={() => navigate("/home")}
          >
            View Store
            <ExternalLink size={16} />
          </button>

        </header>

        {/* WELCOME SECTION */}

        <section className="flex items-center justify-between gap-[20px] p-[30px] max-[700px]:p-[22px] mb-[30px] bg-[linear-gradient(120deg,#251312,#191517,#171719)] border border-[#3a2524] rounded-[14px]">

          <div>

            <span className="text-[#ff6257] text-[10px] tracking-[2px]">
              RHYTHM MANAGEMENT
            </span>

            <h2 className="my-[13px] text-[25px] max-[700px]:text-[21px] font-bold">
              Welcome back, {adminData?.name || "Admin"}!
            </h2>

            <p className="m-0 text-[#999] text-[14px]">
              Manage your store, products, and inventory
              from one place.
            </p>

          </div>

          <div className="text-[#ff5145] opacity-80 max-[700px]:hidden">
            <Music2 size={55} />
          </div>

        </section>

        {/* OVERVIEW CARDS */}

        <section className="grid grid-cols-3 max-[1000px]:grid-cols-1 gap-[20px] mb-[35px]">

          {/* TOTAL PRODUCTS */}

          <div
            className="p-[22px] bg-[#171719] border border-[#2b2b2f] rounded-[12px] cursor-pointer"
            onClick={goToProducts}
          >

            <div className="flex items-center justify-between gap-[10px] text-[#aaa] text-[13px]">
              <span>Total Products</span>

              <div className="w-[38px] h-[38px] flex items-center justify-center bg-[#292022] rounded-[9px] text-[#ff6257]">
                <Package size={20} />
              </div>
            </div>

            <h3 className="mt-[20px] mb-[8px] text-[22px] font-bold">
              {loadingProducts
                ? "Loading..."
                : productsError
                ? "—"
                : totalProducts}
            </h3>

            <p className="m-0 text-[#777] text-[12px]">Products available in your store</p>

          </div>

          {/* TOTAL ORDERS */}

          <div
            className="p-[22px] bg-[#171719] border border-[#2b2b2f] rounded-[12px] cursor-pointer"
            onClick={goToOrders}
          >

            <div className="flex items-center justify-between gap-[10px] text-[#aaa] text-[13px]">
              <span>Total Orders</span>

              <div className="w-[38px] h-[38px] flex items-center justify-center bg-[#292022] rounded-[9px] text-[#ff6257]">
                <ShoppingBag size={20} />
              </div>
            </div>

            <h3 className="mt-[20px] mb-[8px] text-[22px] font-bold">
              {loadingOrders
                ? "Loading..."
                : ordersError
                ? "—"
                : totalOrders}
            </h3>

            <p className="m-0 text-[#777] text-[12px]">Orders placed in your store</p>

          </div>

          {/* CUSTOMERS */}

          <div
            className="p-[22px] bg-[#171719] border border-[#2b2b2f] rounded-[12px] cursor-pointer"
            onClick={goToCustomers}
          >

            <div className="flex items-center justify-between gap-[10px] text-[#aaa] text-[13px]">
              <span>Customers</span>

              <div className="w-[38px] h-[38px] flex items-center justify-center bg-[#292022] rounded-[9px] text-[#ff6257]">
                <Users size={20} />
              </div>
            </div>

            <h3 className="mt-[20px] mb-[8px] text-[22px] font-bold">
              {loadingCustomers
                ? "Loading..."
                : customersError
                ? "—"
                : totalCustomers}
            </h3>

            <p className="m-0 text-[#777] text-[12px]">Registered customers in your store</p>

          </div>

        </section>

        {/* QUICK ACTIONS */}

        <section className="mb-[35px]">

          <div>
            <div>
              <h2 className="m-0 mb-[8px] text-[21px] font-bold">Quick Actions</h2>
              <p className="m-0 mb-[20px] text-[#888] text-[13px]">Choose what you want to do</p>
            </div>
          </div>

          <div className="grid grid-cols-2 max-[700px]:grid-cols-1 gap-[20px]">

            {/* ADD PRODUCT */}

            <button
              type="button"
              className="flex items-center gap-[18px] p-[22px] bg-[#171719] border border-[#2b2b2f] rounded-[12px] text-white text-left cursor-pointer transition-all duration-200 hover:border-[#ff5145] hover:-translate-y-[2px]"
              onClick={goToAddProducts}
            >
              <div className="w-[48px] h-[48px] shrink-0 flex items-center justify-center bg-[#292022] rounded-[10px] text-[#ff6257]">
                <Plus size={24} />
              </div>

              <div>
                <h3 className="m-0 mb-[8px] text-[15px] font-bold">Add New Product</h3>
                <p className="m-0 text-[#888] text-[12px]">Add a new instrument to your store</p>
              </div>
            </button>

            {/* MANAGE PRODUCTS */}

            <button
              type="button"
              className="flex items-center gap-[18px] p-[22px] bg-[#171719] border border-[#2b2b2f] rounded-[12px] text-white text-left cursor-pointer transition-all duration-200 hover:border-[#ff5145] hover:-translate-y-[2px]"
              onClick={goToProducts}
            >
              <div className="w-[48px] h-[48px] shrink-0 flex items-center justify-center bg-[#292022] rounded-[10px] text-[#ff6257]">
                <Package size={24} />
              </div>

              <div>
                <h3 className="m-0 mb-[8px] text-[15px] font-bold">Manage Products</h3>
                <p className="m-0 text-[#888] text-[12px]">View your product collection</p>
              </div>
            </button>

            {/* MANAGE ORDERS */}

            <button
              type="button"
              className="flex items-center gap-[18px] p-[22px] bg-[#171719] border border-[#2b2b2f] rounded-[12px] text-white text-left cursor-pointer transition-all duration-200 hover:border-[#ff5145] hover:-translate-y-[2px]"
              onClick={goToOrders}
            >
              <div className="w-[48px] h-[48px] shrink-0 flex items-center justify-center bg-[#292022] rounded-[10px] text-[#ff6257]">
                <ShoppingBag size={24} />
              </div>

              <div>
                <h3 className="m-0 mb-[8px] text-[15px] font-bold">Manage Orders</h3>
                <p className="m-0 text-[#888] text-[12px]">View and update customer orders</p>
              </div>
            </button>

            {/* MANAGE RETURNS */}

            <button
              type="button"
              className="flex items-center gap-[18px] p-[22px] bg-[#171719] border border-[#2b2b2f] rounded-[12px] text-white text-left cursor-pointer transition-all duration-200 hover:border-[#ff5145] hover:-translate-y-[2px]"
              onClick={goToReturns}
            >
              <div className="w-[48px] h-[48px] shrink-0 flex items-center justify-center bg-[#292022] rounded-[10px] text-[#ff6257]">
                <RotateCcw size={24} />
              </div>

              <div>
                <h3 className="m-0 mb-[8px] text-[15px] font-bold">Manage Returns</h3>
                <p className="m-0 text-[#888] text-[12px]">Review returns, pickups, inspections &amp; refunds</p>
              </div>
            </button>

            {/* MANAGE CUSTOMERS */}

            <button
              type="button"
              className="flex items-center gap-[18px] p-[22px] bg-[#171719] border border-[#2b2b2f] rounded-[12px] text-white text-left cursor-pointer transition-all duration-200 hover:border-[#ff5145] hover:-translate-y-[2px]"
              onClick={goToCustomers}
            >
              <div className="w-[48px] h-[48px] shrink-0 flex items-center justify-center bg-[#292022] rounded-[10px] text-[#ff6257]">
                <Users size={24} />
              </div>

              <div>
                <h3 className="m-0 mb-[8px] text-[15px] font-bold">Manage Customers</h3>
                <p className="m-0 text-[#888] text-[12px]">View registered customers</p>
              </div>
            </button>

          </div>

        </section>

        {/* FOOTER */}

        <footer className="flex max-[700px]:flex-col justify-between gap-[15px] pt-[20px] border-t border-[#29292d] text-[#666] text-[11px]">
          <p>© 2026 RHYTHM Admin Panel</p>
          <p>Manage your sound. Manage your style.</p>
        </footer>

      </main>

    </div>
  );
}

export default AdminDashboard;
