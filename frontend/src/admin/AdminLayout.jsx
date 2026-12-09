import React, { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Music2,
  LayoutDashboard,
  Package,
  Plus,
  ShoppingBag,
  RotateCcw,
  TicketPercent,
  Users,
  ExternalLink,
  LogOut,
  Menu,
  X,
} from "lucide-react";

const ADMIN_NAV_ITEMS = [
  { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Products", path: "/admin/products", icon: Package },
  { label: "Add Product", path: "/admin/add-products", icon: Plus },
  { label: "Orders", path: "/admin/orders", icon: ShoppingBag },
  {
    label: "Returns & Refunds",
    path: "/admin/returns",
    icon: RotateCcw,
    matchPrefix: "/admin/returns",
  },
  { label: "Coupons", path: "/admin/coupons", icon: TicketPercent },
  { label: "Customers", path: "/admin/users", icon: Users },
];

function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  let adminData = null;
  try {
    adminData = JSON.parse(localStorage.getItem("adminData") || "null");
  } catch {
    adminData = null;
  }

  const handleNavigate = (path) => {
    navigate(path);
    setSidebarOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminData");
    window.dispatchEvent(new Event("adminSessionChanged"));
    navigate("/admin-login", { replace: true });
  };

  const navItemClass = (active) =>
    `w-full flex items-center gap-[13px] py-[13px] px-[14px] mb-[7px] border-none rounded-[8px] text-[14px] text-left cursor-pointer transition-all duration-200 ${
      active
        ? "bg-[rgba(255,81,69,0.12)] text-[#ff6257] font-semibold"
        : "bg-transparent text-[#aaa] hover:bg-[#222225] hover:text-white"
    }`;

  return (
    <div className="flex min-h-screen bg-[#0b0b0d] text-[#f5f5f5] font-[Arial,sans-serif]">
      {/* MOBILE MENU BUTTON */}
      <button
        type="button"
        aria-label="Toggle admin navigation"
        className="hidden max-[700px]:flex fixed top-[15px] left-[15px] z-[1100] w-[42px] h-[42px] items-center justify-center bg-[#222225] border border-[#333] rounded-[8px] text-white cursor-pointer"
        onClick={() => setSidebarOpen((prev) => !prev)}
      >
        {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* MOBILE OVERLAY */}
      {sidebarOpen && (
        <div
          className="hidden max-[700px]:block fixed inset-0 z-[999] bg-black/60"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* PERSISTENT SIDEBAR */}
      <aside
        className={`w-[250px] max-[1000px]:w-[220px] max-[700px]:w-[250px] shrink-0 h-screen sticky top-0 py-[25px] px-[18px] box-border flex flex-col bg-[#141416] border-r border-[#29292d] overflow-y-auto max-[700px]:fixed max-[700px]:top-0 max-[700px]:z-[1000] max-[700px]:transition-[left] max-[700px]:duration-250 ${
          sidebarOpen ? "max-[700px]:left-0" : "max-[700px]:-left-[260px]"
        }`}
      >
        {/* BRAND */}
        <div className="flex items-center gap-[12px] pt-[5px] px-[8px] pb-[26px] border-b border-[#29292d]">
          <div className="w-[43px] h-[43px] shrink-0 flex items-center justify-center bg-[#ff5145] rounded-[11px]">
            <Music2 size={25} />
          </div>

          <div>
            <h2 className="m-0 text-[20px] tracking-[2px] font-bold">RHYTHM</h2>
            <span className="block mt-[5px] text-[#777] text-[9px] tracking-[2px]">
              ADMIN PANEL
            </span>
          </div>
        </div>

        {/* NAVIGATION */}
        <div className="mt-[26px]">
          <p className="mx-[12px] mb-[14px] mt-0 text-[#777] text-[11px] tracking-[1.5px]">
            MENU
          </p>

          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.matchPrefix
              ? location.pathname.startsWith(item.matchPrefix)
              : location.pathname === item.path;

            return (
              <button
                key={item.path}
                type="button"
                className={navItemClass(active)}
                onClick={() => handleNavigate(item.path)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            className="w-full flex items-center gap-[13px] py-[13px] px-[14px] mt-[8px] border border-[#2c2c32] rounded-[8px] text-[13px] text-[#bbb] bg-transparent cursor-pointer transition-all duration-200 hover:bg-[#1e1e22] hover:text-white hover:border-[#ff5145]"
            onClick={() => handleNavigate("/home")}
          >
            <ExternalLink size={17} />
            <span>View Store</span>
          </button>
        </div>

        {/* SIDEBAR FOOTER */}
        <div className="mt-auto pt-[22px] border-t border-[#29292d]">
          <div className="flex items-center gap-[12px] px-[5px] pb-[18px]">
            <div className="w-[38px] h-[38px] shrink-0 flex items-center justify-center bg-[#ff5145] rounded-full font-bold">
              {adminData?.name ? adminData.name.charAt(0).toUpperCase() : "A"}
            </div>

            <div className="min-w-0">
              <strong className="block text-[13px] truncate">
                {adminData?.name || "Administrator"}
              </strong>
              <span className="block mt-[4px] text-[#888] text-[11px]">
                Admin
              </span>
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

      {/* ACTIVE ADMIN PAGE */}
      <div className="flex-1 min-w-0 max-[700px]:w-full max-[700px]:pt-[58px]">
        <Outlet />
      </div>
    </div>
  );
}

export default AdminLayout;
