
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Package,
  Truck,
  ArrowLeft,
  ShoppingBag,
  CalendarDays,
  CreditCard,
  ChevronRight,
  RefreshCw
} from "lucide-react";

const API_URL = "http://localhost:5000/api";

function MyOrders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = useCallback(async () => {
    const token = localStorage.getItem("rhythm-token");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/orders/my-orders`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load orders");
      }

      setOrders(data.orders || []);
    } catch (err) {
      console.error("Orders Error:", err);
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const getStatusBadgeClass = (status) => {
    const value = (status || "").toLowerCase();

    if (value === "delivered") {
      return "border-emerald-500/30 bg-emerald-500/15 text-emerald-400";
    }
    if (value === "cancelled") {
      return "border-red-500/30 bg-red-500/15 text-red-400";
    }
    if (value === "shipped" || value === "out for delivery") {
      return "border-sky-500/30 bg-sky-500/15 text-sky-400";
    }

    return "border-amber-500/30 bg-amber-500/15 text-amber-300";
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  };

  const formatPrice = (price) => {
    return `₹${Number(price || 0).toLocaleString("en-IN")}`;
  };

  const handleTrackOrder = (order) => {
    const id = order.orderId || order._id;

    navigate(`/track-orders?orderId=${encodeURIComponent(id)}`);
  };

  return (
    <div className="min-h-screen bg-[#0d0d0f] px-[5%] py-10 text-white">
      <div className="mx-auto max-w-[1000px]">
        {/* HEADER */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#25252c] pb-6">
          <button
            onClick={() => navigate("/profile")}
            className="inline-flex items-center gap-2 rounded-lg border border-[#303038] bg-[#16161a] px-4 py-2 text-sm text-zinc-200 transition hover:border-[#ff5145] hover:text-[#ff5145] cursor-pointer"
          >
            <ArrowLeft size={19} />
            Back to Profile
          </button>

          <div className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-[#ff5145]/12 text-[#ff5145]">
              <ShoppingBag size={26} />
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold">My Orders</h1>

            <p className="mt-1 text-xs sm:text-sm text-zinc-400">
              View and manage all your Rhythm purchases
            </p>
          </div>

          <button
            onClick={fetchOrders}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-[#303038] bg-[#16161a] px-4 py-2 text-sm text-zinc-200 transition hover:border-[#ff5145] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {/* ORDER COUNT */}
        <div className="mb-7 flex items-center justify-between rounded-xl border border-[#292930] bg-[#151519] px-5 py-4">
          <div className="flex items-center gap-3 text-sm text-zinc-300">
            <Package size={22} className="text-[#ff5145]" />
            <span>Total Orders</span>
          </div>

          <strong className="text-xl font-bold text-white">
            {orders.length}
          </strong>
        </div>

        {/* LOADING */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 text-zinc-400">
            <div className="mb-4 h-10 w-10 animate-spin rounded-full border-3 border-zinc-700 border-t-[#ff5145]" />
            <p>Loading your orders...</p>
          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-8 text-center text-red-300">
            <p>{error}</p>

            <button
              onClick={fetchOrders}
              className="mt-4 rounded-lg bg-[#ff5145] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#e94338] cursor-pointer"
            >
              Try Again
            </button>
          </div>
        )}

        {/* EMPTY ORDERS */}
        {!loading && !error && orders.length === 0 && (
          <div className="mx-auto my-10 max-w-md rounded-2xl border border-[#292930] bg-[#151519] p-10 text-center">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#ff5145]/12 text-[#ff5145]">
              <ShoppingBag size={42} />
            </div>

            <h2 className="text-2xl font-bold text-white">No Orders Yet</h2>

            <p className="mt-2.5 text-sm text-zinc-400">
              You haven't purchased any musical instruments yet.
              Explore our collection and find your rhythm!
            </p>

            <button
              onClick={() => navigate("/products")}
              className="mt-6 rounded-lg bg-[#ff5145] px-6 py-3 text-sm font-bold text-white hover:bg-[#e94338] cursor-pointer"
            >
              Explore Products
            </button>
          </div>
        )}

        {/* ORDERS LIST */}
        {!loading && !error && orders.length > 0 && (
          <div className="space-y-6">
            {orders.map((order) => (
              <div
                key={order._id || order.orderId}
                className="rounded-2xl border border-[#292930] bg-[#151519] p-5 sm:p-6"
              >
                {/* ORDER HEADER */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold tracking-widest text-zinc-500">
                      ORDER ID
                    </span>

                    <h3 className="mt-0.5 font-mono text-sm sm:text-base font-bold text-white break-all">
                      #{order.orderId || order._id}
                    </h3>
                  </div>

                  <span
                    className={`rounded-full border px-3.5 py-1 text-xs font-semibold ${getStatusBadgeClass(
                      order.orderStatus || order.status
                    )}`}
                  >
                    {order.orderStatus || order.status || "Pending"}
                  </span>
                </div>

                <div className="my-5 h-px bg-[#282830]" />

                {/* PRODUCTS */}
                <div className="space-y-3.5">
                  {(order.items || []).map((item, index) => (
                    <div
                      key={item._id || index}
                      className="flex items-center gap-4"
                    >
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#1e1e24] p-2">
                        {item.image || item.productImage ? (
                          <img
                            src={item.image || item.productImage}
                            alt={item.productName || item.name || "Product"}
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <Package size={28} className="text-zinc-500" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm sm:text-base font-semibold text-white truncate">
                          {item.productName ||
                            item.name ||
                            "Musical Instrument"}
                        </h4>

                        <p className="mt-0.5 text-xs text-zinc-400">
                          Quantity: {item.quantity || 1}
                        </p>
                      </div>

                      <strong className="text-sm sm:text-base font-bold text-white">
                        {formatPrice(
                          (item.price || 0) * (item.quantity || 1)
                        )}
                      </strong>
                    </div>
                  ))}
                </div>

                <div className="my-5 h-px bg-[#282830]" />

                {/* ORDER DETAILS */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="flex items-center gap-3">
                    <CalendarDays size={18} className="text-[#ff5145] shrink-0" />

                    <div>
                      <span className="block text-[11px] text-zinc-500">
                        Order Date
                      </span>
                      <p className="text-xs sm:text-sm font-medium text-zinc-200">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <CreditCard size={18} className="text-[#ff5145] shrink-0" />

                    <div>
                      <span className="block text-[11px] text-zinc-500">
                        Payment Status
                      </span>
                      <p className="text-xs sm:text-sm font-medium text-zinc-200">
                        {order.paymentStatus || "Pending"}
                      </p>
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <span className="block text-[11px] text-zinc-500">
                      Total Amount
                    </span>

                    <strong className="text-lg font-extrabold text-[#ff5145]">
                      {formatPrice(order.totalAmount)}
                    </strong>
                  </div>
                </div>

                {/* TRACK BUTTON */}
                <button
                  onClick={() => handleTrackOrder(order)}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#32323a] bg-[#1d1d22] py-3 text-sm font-semibold text-white transition hover:border-[#ff5145] hover:text-[#ff5145] cursor-pointer"
                >
                  <Truck size={19} />
                  Track My Order
                  <ChevronRight size={19} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default MyOrders;
