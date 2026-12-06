
import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  ArrowLeft,
  Package,
  CheckCircle2,
  Truck,
  MapPin,
  CalendarDays,
  CreditCard,
  Music2,
} from "lucide-react";

const API_URL = "http://localhost:5000/api";

const trackingSteps = [
  {
    title: "Order Placed",
    description: "Your order has been successfully placed.",
    icon: Package,
    status: "Pending",
  },
  {
    title: "Order Confirmed",
    description: "Your order has been confirmed.",
    icon: CheckCircle2,
    status: "Confirmed",
  },
  {
    title: "Shipped",
    description: "Your order has been shipped.",
    icon: Truck,
    status: "Shipped",
  },
  {
    title: "Out for Delivery",
    description: "Your order is on its way to you.",
    icon: MapPin,
    status: "Out for Delivery",
  },
  {
    title: "Delivered",
    description: "Your order has been delivered.",
    icon: CheckCircle2,
    status: "Delivered",
  },
];

function TrackOrders() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const targetOrderId = searchParams.get("orderId");

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Automatically fetch logged-in user's orders
  useEffect(() => {
    const fetchMyOrders = async () => {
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
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("rhythm-token");
          navigate("/login");
          return;
        }

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to fetch your orders"
          );
        }

        setOrders(Array.isArray(data.orders) ? data.orders : []);
      } catch (err) {
        console.error("Fetch My Orders Error:", err);
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    fetchMyOrders();
  }, [navigate]);

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const formatPrice = (price) => {
    return `₹${Number(price || 0).toLocaleString("en-IN")}`;
  };

  const getCurrentStep = (status) => {
    return trackingSteps.findIndex(
      (step) =>
        step.status.toLowerCase() ===
        (status || "Pending").toLowerCase()
    );
  };

  const renderTimeline = (order) => {
    const status = order.orderStatus || "Pending";
    const currentStep = getCurrentStep(status);

    if (status.toLowerCase() === "cancelled") {
      return (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-red-300">
          <h3 className="text-lg font-bold text-red-400">Order Cancelled</h3>
          <p className="mt-1.5 text-sm">
            {order.cancellationReason || "This order has been cancelled."}
          </p>
        </div>
      );
    }

    return (
      <div className="rounded-2xl border border-[#292930] bg-[#151519] p-6">
        <h2 className="text-lg font-bold text-white">Delivery Progress</h2>

        <p className="mt-1 mb-6 text-xs text-zinc-400">
          Track the journey of your musical instrument.
        </p>

        <div className="space-y-4">
          {trackingSteps.map((step, index) => {
            const Icon = step.icon;
            const completed = index <= currentStep;
            const active = index === currentStep;

            return (
              <div
                key={step.status}
                className="relative flex items-start gap-4 pb-4 last:pb-0"
              >
                <div
                  className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border ${
                    completed
                      ? "border-[#ff5145] bg-[#ff5145] text-white"
                      : "border-[#32323a] bg-[#1c1c21] text-zinc-500"
                  }`}
                >
                  <Icon size={20} />
                </div>

                <div className="flex-1 pt-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3
                      className={`text-sm font-bold ${
                        completed ? "text-white" : "text-zinc-500"
                      }`}
                    >
                      {step.title}
                    </h3>

                    {active && (
                      <span className="rounded-full bg-[#ff5145]/15 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#ff5145]">
                        CURRENT STATUS
                      </span>
                    )}
                  </div>

                  <p className="mt-0.5 text-xs text-zinc-400">
                    {step.description}
                  </p>
                </div>

                {index !== trackingSteps.length - 1 && (
                  <div
                    className={`absolute top-11 left-[21px] h-[calc(100%-26px)] w-0.5 ${
                      index < currentStep ? "bg-[#ff5145]" : "bg-[#2e2e36]"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0d0d0f] px-[5%] py-10 text-white">
      <div className="mx-auto max-w-[960px]">
        {/* HEADER */}
        <button
          onClick={() => navigate("/profile")}
          className="mb-6 inline-flex items-center gap-2 rounded-lg border border-[#303038] bg-[#16161a] px-4 py-2 text-sm text-zinc-200 transition hover:border-[#ff5145] hover:text-[#ff5145] cursor-pointer"
        >
          <ArrowLeft size={19} />
          Back to Profile
        </button>

        <div className="mb-10 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ff5145]/12 text-[#ff5145]">
            <Music2 size={29} />
          </div>

          <h1 className="text-3xl font-extrabold text-white">
            Track Your Orders
          </h1>

          <p className="mt-1.5 text-sm text-zinc-400">
            Follow all your Rhythm purchases every step of the way.
          </p>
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
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center text-sm text-red-300">
            {error}
          </div>
        )}

        {/* EMPTY ORDERS */}
        {!loading && !error && orders.length === 0 && (
          <div className="mx-auto my-10 max-w-md rounded-2xl border border-[#292930] bg-[#151519] p-10 text-center">
            <Package size={48} className="mx-auto mb-4 text-[#ff5145]" />
            <h2 className="text-2xl font-bold text-white">No Orders Yet</h2>
            <p className="mt-2 text-sm text-zinc-400">
              You haven't placed any orders yet. Your purchases will appear
              here.
            </p>

            <button
              onClick={() => navigate("/products")}
              className="mt-6 rounded-lg bg-[#ff5145] px-6 py-3 text-sm font-bold text-white hover:bg-[#e94338] cursor-pointer"
            >
              Explore Instruments
            </button>
          </div>
        )}

        {/* ALL CUSTOMER ORDERS */}
        {!loading && !error && orders.length > 0 && (() => {
          const displayedOrders = targetOrderId
            ? orders.filter(
                (order) =>
                  order.orderId === targetOrderId ||
                  order._id === targetOrderId
              )
            : orders;

          const ordersToRender =
            displayedOrders.length > 0 ? displayedOrders : orders;

          return (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-white">
                  {targetOrderId && displayedOrders.length > 0
                    ? `Order #${targetOrderId}`
                    : `Your Orders (${ordersToRender.length})`}
                </h2>

                {targetOrderId && (
                  <button
                    type="button"
                    onClick={() => setSearchParams({})}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#303038] bg-[#16161a] px-4 py-2 text-sm text-zinc-200 hover:border-[#ff5145] hover:text-[#ff5145] cursor-pointer"
                  >
                    View All Orders
                  </button>
                )}
              </div>

              {ordersToRender.map((order) => {
                const status = order.orderStatus || "Pending";
                const isCancelled = status.toLowerCase() === "cancelled";

                return (
                  <div
                    key={order._id}
                    className="space-y-5 rounded-3xl border border-[#2c2c34] bg-[#111114] p-5 sm:p-7"
                  >
                    {/* ORDER SUMMARY */}
                    <div className="rounded-2xl border border-[#292930] bg-[#151519] p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="text-[11px] font-bold tracking-widest text-zinc-500">
                            ORDER ID
                          </span>
                          <h2 className="mt-0.5 font-mono text-base sm:text-lg font-bold text-white break-all">
                            #{order.orderId || order._id}
                          </h2>
                        </div>

                        <span
                          className={`rounded-full border px-3.5 py-1 text-xs font-semibold ${
                            isCancelled
                              ? "border-red-500/30 bg-red-500/15 text-red-400"
                              : "border-[#ff5145]/30 bg-[#ff5145]/15 text-[#ff655b]"
                          }`}
                        >
                          {status}
                        </span>
                      </div>

                      <div className="my-5 h-px bg-[#282830]" />

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="flex items-center gap-3">
                          <CalendarDays
                            size={19}
                            className="text-[#ff5145] shrink-0"
                          />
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
                          <CreditCard
                            size={19}
                            className="text-[#ff5145] shrink-0"
                          />
                          <div>
                            <span className="block text-[11px] text-zinc-500">
                              Payment Status
                            </span>
                            <p className="text-xs sm:text-sm font-medium text-zinc-200">
                              {order.paymentStatus || "Pending"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <Package
                            size={19}
                            className="text-[#ff5145] shrink-0"
                          />
                          <div>
                            <span className="block text-[11px] text-zinc-500">
                              Payment Method
                            </span>
                            <p className="text-xs sm:text-sm font-medium text-zinc-200">
                              {order.paymentMethod || "Not available"}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* DELIVERY TIMELINE */}
                    {renderTimeline(order)}

                    {/* ORDERED PRODUCTS */}
                    <div className="rounded-2xl border border-[#292930] bg-[#151519] p-5 sm:p-6">
                      <h2 className="mb-4 text-lg font-bold text-white">
                        Ordered Products
                      </h2>

                      <div className="space-y-3.5">
                        {(order.items || []).map((item, index) => (
                          <div
                            key={item._id || index}
                            className="flex items-center gap-4 border-b border-[#27272e] pb-3.5 last:border-b-0 last:pb-0"
                          >
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#1e1e24] p-2">
                              {item.image ? (
                                <img
                                  src={item.image}
                                  alt={item.name || "Product"}
                                  className="max-h-full max-w-full object-contain"
                                />
                              ) : (
                                <Package size={28} className="text-zinc-500" />
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <h3 className="text-sm font-bold text-white truncate">
                                {item.name || "Musical Instrument"}
                              </h3>

                              <p className="text-xs text-zinc-400">
                                Quantity: {item.quantity || 1}
                              </p>

                              <p className="text-xs text-zinc-500">
                                Price: {formatPrice(item.price)}
                              </p>
                            </div>

                            <strong className="text-sm font-bold text-white">
                              {formatPrice(
                                item.itemTotal ??
                                  (item.price || 0) * (item.quantity || 1)
                              )}
                            </strong>
                          </div>
                        ))}
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-[#282830] pt-4 text-base text-white">
                        <span>Total Amount</span>
                        <strong className="text-lg font-extrabold text-[#ff5145]">
                          {formatPrice(order.totalAmount)}
                        </strong>
                      </div>
                    </div>

                    {/* DELIVERY ADDRESS */}
                    {order.shippingAddress && (
                      <div className="flex items-start gap-4 rounded-2xl border border-[#292930] bg-[#151519] p-5 sm:p-6">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ff5145]/12 text-[#ff5145]">
                          <MapPin size={22} />
                        </div>

                        <div>
                          <h3 className="text-base font-bold text-white">
                            Delivery Address
                          </h3>

                          <p className="mt-1 text-xs sm:text-sm leading-relaxed text-zinc-400">
                            {[
                              order.shippingAddress.name,
                              order.shippingAddress.address,
                              order.shippingAddress.city,
                              order.shippingAddress.state,
                              order.shippingAddress.pincode,
                              order.shippingAddress.phone,
                            ]
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>
    </div>
  );
}

export default TrackOrders;
