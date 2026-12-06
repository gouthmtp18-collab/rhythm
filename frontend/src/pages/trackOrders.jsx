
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
  RotateCcw,
  Eye,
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
        <div className="p-[25px] bg-[#fff4f3] border border-[#ffd7d3] rounded-[14px]">
          <h3 className="text-[#d9433b] text-[19px] mt-0 mx-0 mb-[8px]">Order Cancelled</h3>
          <p className="text-[#76514e] m-0 leading-[1.6]">
            {order.cancellationReason ||
              "This order has been cancelled."}
          </p>
        </div>
      );
    }

    return (
      <div className="p-[30px] max-[600px]:p-[20px] border border-[#eeeeee] rounded-[18px] max-[600px]:rounded-[14px] bg-[#ffffff] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
        <h2 className="font-['Manrope',sans-serif] text-[22px] font-extrabold text-[#171717] mt-0 mx-0 mb-[8px]">Delivery Progress</h2>

        <p className="text-[14px] text-[#777777] m-0 leading-[1.6]">
          Track the journey of your musical instrument.
        </p>

        <div className="flex max-[600px]:flex-col justify-between items-start relative mt-[42px] max-[900px]:mt-[35px] max-[600px]:mt-[28px] gap-[8px] max-[600px]:gap-0">
          {trackingSteps.map((step, index) => {
            const Icon = step.icon;
            const completed = index <= currentStep;
            const active = index === currentStep;

            return (
              <div
                className="flex-1 min-w-0 max-[600px]:w-full max-[600px]:min-h-[105px] relative flex max-[600px]:flex-row flex-col items-center max-[600px]:items-start text-center max-[600px]:text-left max-[600px]:gap-[15px]"
                key={step.status}
              >
                <div
                  className={`w-[52px] h-[52px] max-[900px]:w-[45px] max-[900px]:h-[45px] max-[600px]:w-[43px] max-[600px]:h-[43px] max-[600px]:shrink-0 rounded-full flex items-center justify-center border-2 relative z-[2] transition-all duration-300 ${
                    active
                      ? "bg-[#ff5148] text-[#ffffff] border-[#ff5148] shadow-[0_0_0_6px_rgba(255,81,72,0.12)]"
                      : completed
                      ? "bg-[#fff0ef] border-[#ff5148] text-[#ff5148]"
                      : "bg-[#f5f5f5] text-[#a2a2a2] border-[#e8e8e8]"
                  }`}
                >
                  <Icon size={21} />
                      <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>

                <div className="mt-[17px] max-[600px]:mt-[3px] max-w-[160px] max-[600px]:max-w-none">
                  <h3 className="text-[14px] font-extrabold text-[#171717] mt-0 mx-0 mb-[7px]">{step.title}</h3>
                  <p className="text-[12px] max-[900px]:text-[11px] max-[600px]:text-[12px] text-[#777777] leading-[1.5] m-0">{step.description}</p>

                  {active && (
                    <span className="inline-block mt-[10px] py-[5px] px-[9px] rounded-[5px] bg-[#fff0ef] text-[#e9433b] text-[9px] font-extrabold tracking-[0.6px]">
                      CURRENT STATUS
                    </span>
                  )}
                      <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>

                {index !== trackingSteps.length - 1 && (
                  <div
                    className={`absolute h-[3px] w-[calc(100%-55px)] top-[25px] max-[900px]:top-[22px] left-[calc(50%+28px)] max-[600px]:w-[3px] max-[600px]:h-[65px] max-[600px]:top-[45px] max-[600px]:left-[20px] z-[1] ${
                      index < currentStep ? "bg-[#ff5148]" : "bg-[#e9e9e9]"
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
    <div className="w-full min-h-screen bg-[#ffffff] text-[#292929] font-['DM_Sans',sans-serif] py-[65px] px-[7%] max-[900px]:py-[45px] max-[900px]:px-[5%] max-[600px]:pt-[30px] max-[600px]:px-[16px] max-[600px]:pb-[50px] box-border">
      <div className="w-full max-w-[1450px] mx-auto">

        {/* HEADER */}

        <button
          className="inline-flex items-center justify-center gap-[12px] py-[17px] px-[25px] max-[600px]:py-[13px] max-[600px]:px-[18px] bg-[#171717] text-[#ffffff] border-0 rounded-[12px] text-[16px] max-[600px]:text-[14px] font-bold cursor-pointer transition-all duration-300 mb-[30px] max-[600px]:mb-[25px] hover:bg-[#ff5148] hover:-translate-y-[2px] hover:shadow-[0_8px_20px_rgba(255,81,72,0.2)]"
          onClick={() => navigate("/profile")}
        >
          <ArrowLeft size={19} />
          Back to Profile
        </button>

        <div className="mb-[35px]">
          <div className="w-[46px] h-[46px] flex items-center justify-center text-[#ff5148] mb-[12px]">
            <Music2 size={29} />
          </div>

          <h1 className="font-['Manrope',sans-serif] text-[clamp(32px,4vw,45px)] max-[600px]:text-[29px] max-[380px]:text-[25px] font-extrabold tracking-[-1.5px] max-[600px]:tracking-[-0.8px] text-[#171717] mt-0 mx-0 mb-[10px]">Track Your Orders</h1>

          <p className="text-[17px] max-[600px]:text-[14px] text-[#777777] m-0 leading-[1.6]">
            Follow all your Rhythm purchases every step of the way.
          </p>
        </div>

        {/* LOADING */}

        {loading && (
          <div className="min-h-[220px] flex flex-col justify-center items-center gap-[18px] text-[#777777]">
            <div className="w-[42px] h-[42px] border-4 border-[#ffe2df] border-t-[#ff5148] rounded-full animate-spin"></div>
            <p className="text-[15px] font-semibold">Loading your orders...</p>
          </div>
        )}

        {/* ERROR */}

        {!loading && error && (
          <div className="p-[22px] bg-[#fff3f2] text-[#d9433b] border border-[#ffd4d0] rounded-[12px] text-center font-semibold">
            {error}
          </div>
        )}

        {/* EMPTY ORDERS */}

        {!loading && !error && orders.length === 0 && (
          <div className="py-[65px] px-[25px] text-center bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.04)]">
            <Package size={48} className="text-[#ff5148] mb-[18px] mx-auto" />
            <h2 className="text-[#171717] text-[25px] mt-0 mx-0 mb-[10px]">No Orders Yet</h2>
            <p className="text-[#777777] text-[15px] leading-[1.7] mt-0 mx-auto mb-[25px] max-w-[430px]">
              You haven't placed any orders yet.
              Your purchases will appear here.
            </p>

            <button
              onClick={() => navigate("/products")}
              className="py-[14px] px-[25px] border-0 rounded-[9px] bg-[#ff5148] text-white text-[14px] font-bold cursor-pointer transition-all duration-300 hover:bg-[#e9433b] hover:-translate-y-[2px]"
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
          <div className="w-full">

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
              <h2 className="font-['Manrope',sans-serif] text-[27px] max-[600px]:text-[23px] font-extrabold text-[#171717] mt-0 mx-0 mb-[25px]">
                {targetOrderId && displayedOrders.length > 0
                  ? `Order #${targetOrderId}`
                  : `Your Orders (${ordersToRender.length})`}
              </h2>

              {targetOrderId && (
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-[12px] py-[17px] px-[25px] max-[600px]:py-[13px] max-[600px]:px-[18px] bg-[#171717] text-[#ffffff] border-0 rounded-[12px] text-[16px] max-[600px]:text-[14px] font-bold cursor-pointer transition-all duration-300 mb-[30px] max-[600px]:mb-[25px] hover:bg-[#ff5148] hover:-translate-y-[2px] hover:shadow-[0_8px_20px_rgba(255,81,72,0.2)]"
                  onClick={() => setSearchParams({})}
                >
                  View All Orders
                </button>
              )}
            </div>

            {ordersToRender.map((order) => {
              const status = order.orderStatus || "Pending";
              const isCancelled =
                status.toLowerCase() === "cancelled";

              return (
                <div
                  className="w-full flex flex-col gap-[24px] mb-[45px]"
                  key={order._id}
                >

                  {/* ORDER SUMMARY */}

                  <div className="w-full p-[30px] max-[600px]:p-[20px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] max-[600px]:rounded-[14px] shadow-[0_5px_25px_rgba(0,0,0,0.045)] box-border">
                    <div className="flex max-[380px]:flex-col justify-between items-center max-[380px]:items-start gap-[20px] flex-wrap">
                      <div>
                        <span className="block text-[#777777] text-[11px] font-extrabold tracking-[1.5px] mb-[9px]">ORDER ID</span>
                        <h2 className="font-['Manrope',sans-serif] text-[21px] max-[600px]:text-[16px] font-extrabold text-[#171717] m-0 break-all">
                          #{order.orderId || order._id}
                        </h2>
                            <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>

                      <span
                        className={`inline-flex items-center justify-center py-[10px] px-[18px] rounded-[30px] text-[13px] font-extrabold whitespace-nowrap ${
                          isCancelled
                            ? "bg-[#fff0ef] text-[#d9433b]"
                            : "bg-[#eaf8f0] text-[#188653]"
                        }`}
                      >
                        {status}
                      </span>
                          <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>

                    <div className="h-[1px] bg-[#eeeeee] my-[25px] mx-0"></div>

                    <div className="grid grid-cols-3 max-[900px]:grid-cols-2 max-[600px]:grid-cols-1 gap-[25px] max-[600px]:gap-[20px]">
                      <div className="flex items-start gap-[13px] min-w-0">
                        <CalendarDays size={19} className="shrink-0 text-[#ff5148] mt-[3px]" />
                        <div>
                          <span className="block text-[13px] text-[#777777] mb-[7px]">Order Date</span>
                          <p className="text-[15px] font-bold text-[#171717] m-0 break-all">{formatDate(order.createdAt)}</p>
                              <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>
                            <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>

                      <div className="flex items-start gap-[13px] min-w-0">
                        <CreditCard size={19} className="shrink-0 text-[#ff5148] mt-[3px]" />
                        <div>
                          <span className="block text-[13px] text-[#777777] mb-[7px]">Payment Status</span>
                          <p className="text-[15px] font-bold text-[#171717] m-0 break-all">
                            {(order.orderStatus || order.status) === "Delivered" &&
                            (!order.paymentStatus ||
                              order.paymentStatus === "Pending")
                              ? "Payment Success"
                              : order.paymentStatus || "Pending"}
                          </p>
                              <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>
                            <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>

                      <div className="flex items-start gap-[13px] min-w-0">
                        <Package size={19} className="shrink-0 text-[#ff5148] mt-[3px]" />
                        <div>
                          <span className="block text-[13px] text-[#777777] mb-[7px]">Payment Method</span>
                          <p className="text-[15px] font-bold text-[#171717] m-0 break-all">{order.paymentMethod || "Not available"}</p>
                              <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>
                            <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>
                          <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>
                        <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>

                  {/* DELIVERY TIMELINE */}

                  {renderTimeline(order)}

                  {/* ORDERED PRODUCTS */}

                  <div className="p-[30px] max-[600px]:p-[20px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] max-[600px]:rounded-[14px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                    <h2 className="font-['Manrope',sans-serif] text-[22px] font-extrabold text-[#171717] mt-0 mx-0 mb-[22px]">Ordered Products</h2>

                    {(order.items || []).map((item, index) => (
                      <div
                        className="flex items-center max-[600px]:flex-wrap gap-[20px] max-[600px]:gap-[12px] py-[20px] px-0 border-b border-[#eeeeee]"
                        key={item._id || index}
                      >
                        <div className="w-[95px] h-[95px] max-[600px]:w-[72px] max-[600px]:h-[72px] max-[380px]:w-[62px] max-[380px]:h-[62px] shrink-0 rounded-[12px] bg-[#f8f8f8] flex items-center justify-center text-[#ff5148] overflow-hidden">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name || "Product"}
                              className="w-full h-full object-contain p-[8px] box-border"
                            />
                          ) : (
                            <Package size={30} />
                          )}
                              <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>

                        <div className="flex-1 min-w-0">
                          <h3 className="text-[#171717] text-[16px] max-[600px]:text-[14px] font-extrabold mt-0 mx-0 mb-[9px]">
                            {item.name || "Musical Instrument"}
                          </h3>

                          <p className="text-[#777777] text-[13px] my-[5px] mx-0">
                            Quantity: {item.quantity || 1}
                          </p>

                          <p className="text-[#777777] text-[13px] my-[5px] mx-0">
                            Price: {formatPrice(item.price)}
                          </p>
                              <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>

                        <strong className="text-[#171717] text-[16px] max-[600px]:text-[14px] max-[600px]:ml-auto font-extrabold whitespace-nowrap">
                          {formatPrice(
                            item.itemTotal ??
                              (item.price || 0) * (item.quantity || 1)
                          )}
                        </strong>
                            <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>
                    ))}

                    <div className="flex justify-between items-center gap-[15px] pt-[24px]">
                      <span className="text-[#777777] text-[15px] font-semibold">Total Amount</span>
                      <strong className="font-['Manrope',sans-serif] text-[25px] max-[600px]:text-[21px] text-[#ff5148] font-extrabold">
                        {formatPrice(order.totalAmount)}
                      </strong>
                          <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>
                        <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>

                  {/* DELIVERY ADDRESS */}

                  {order.shippingAddress && (
                    <div className="flex items-start gap-[17px] py-[25px] px-[30px] max-[600px]:p-[20px] bg-[#fff8f7] border border-[#ffe5e2] rounded-[16px]">
                      <div className="w-[46px] h-[46px] shrink-0 rounded-[12px] bg-[#ffe5e2] text-[#ff5148] flex items-center justify-center">
                        <MapPin size={23} />
                            <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>

                      <div>
                        <h3 className="text-[16px] text-[#171717] font-extrabold mt-0 mx-0 mb-[8px]">Delivery Address</h3>

                        <p className="text-[14px] max-[600px]:text-[13px] text-[#777777] leading-[1.8] m-0">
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
                            <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>
                          <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                </div>
                  )}

                      <span className="text-[#171717] text-[14px]">Order tracking &amp; return details:</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        className="inline-flex items-center gap-[7px] py-[9px] px-[15px] rounded-[9px] bg-[#171717] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#ff5148]"
                      >
                        <Eye size={15} />
                        View Order Details
                      </button>
                    </div>
                  )}

                  {/* RETURN REQUESTS LINKED TO THIS ORDER */}
                  {Array.isArray(order.returnRequests) &&
                    order.returnRequests.length > 0 && (
                      <div className="p-[25px] bg-[#ffffff] border border-[#eeeeee] rounded-[18px] shadow-[0_5px_25px_rgba(0,0,0,0.035)]">
                        <h3 className="font-['Manrope',sans-serif] text-[18px] font-extrabold text-[#171717] mb-[14px] flex items-center gap-[9px]">
                          <RotateCcw size={18} className="text-[#ff5148]" />
                          Return Requests
                        </h3>
                        <div className="flex flex-col gap-[12px]">
                          {order.returnRequests.map((ret) => (
                            <div
                              key={ret._id}
                              className="p-[14px] rounded-[12px] bg-[#fff7f6] border border-[#ffe2df] flex flex-wrap items-center justify-between gap-[10px]"
                            >
                              <div>
                                <strong className="text-[#171717] text-[14px]">
                                  {ret.returnId}
                                </strong>
                                <p className="text-[#777777] text-[12px] mt-[3px]">
                                  Status: {ret.status.replaceAll("_", " ")} · Reason:{" "}
                                  {ret.reason}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/returns/${ret.returnId}`)}
                                className="py-[9px] px-[14px] rounded-[8px] bg-[#ff5148] text-white text-[12px] font-bold border-0 cursor-pointer hover:bg-[#e9433b]"
                              >
                                Track Return
                              </button>
                            </div>
                          ))}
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
