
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

  const getStatusClass = (status) => {
    const value = (status || "").toLowerCase();

    if (value === "delivered") return "delivered";
    if (value === "cancelled") return "cancelled";
    if (value === "shipped") return "shipped";
    if (value === "out for delivery") return "out-for-delivery";

    return "processing";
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
    <div className="min-h-screen bg-[#080808] text-[#fff] pt-[55px] px-[20px] pb-[80px] max-[700px]:pt-[30px] max-[700px]:px-[14px] max-[700px]:pb-[55px] font-['Poppins',sans-serif]">

      <div className="w-full max-w-[1050px] mx-auto">

        {/* HEADER */}

        <div className="relative mb-[35px]">

          <button
            className="inline-flex items-center gap-[9px] bg-[#1b1b1b] border border-[#333] rounded-[9px] py-[11px] px-[17px] text-[#ddd] font-inherit text-[13px] cursor-pointer transition-all duration-300 hover:border-[#ff6258] hover:text-[#ff6258]"
            onClick={() => navigate("/profile")}
          >
            <ArrowLeft size={19} />
            Back to Profile
          </button>

          <div className="text-center mt-[30px]">
            <div className="w-[62px] h-[62px] rounded-[18px] bg-[#281a19] border border-[#57302d] text-[#ff6258] flex items-center justify-center mt-0 mx-auto mb-[15px]">
              <ShoppingBag size={27} />
            </div>

            <h1 className="text-[32px] max-[700px]:text-[26px] font-bold mb-[8px]">My Orders</h1>

            <p className="text-[#999] text-[14px] max-[700px]:text-[12px]">
              View and manage all your Rhythm purchases
            </p>
          </div>

          <button
            className="inline-flex items-center gap-[9px] bg-[#1b1b1b] border border-[#333] rounded-[9px] py-[11px] px-[17px] text-[#ddd] font-inherit text-[13px] cursor-pointer transition-all duration-300 hover:border-[#ff6258] hover:text-[#ff6258] absolute max-[700px]:static right-0 top-0 max-[700px]:mt-[15px]"
            onClick={fetchOrders}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

        </div>

        {/* ORDER COUNT */}

        <div className="flex items-center justify-between py-[20px] px-[25px] bg-[#151515] border border-[#292929] rounded-[15px] mb-[25px]">
          <div className="flex items-center gap-[13px] text-[#ff6258]">
            <Package size={22} />
            <span className="text-[#ccc] text-[15px]">Total Orders</span>
          </div>

          <strong className="text-[23px] text-[#fff]">{orders.length}</strong>
        </div>

        {/* LOADING */}

        {loading && (
          <div className="text-center py-[70px] px-[20px] text-[#aaa]">
            <div className="w-[38px] h-[38px] border-[3px] border-[#333] border-t-[#ff6258] rounded-full mt-0 mx-auto mb-[18px] animate-spin"></div>
            <p>Loading your orders...</p>
          </div>
        )}

        {/* ERROR */}

        {!loading && error && (
          <div className="text-center py-[70px] px-[20px] text-[#ff7777]">
            <p>{error}</p>

            <button
              onClick={fetchOrders}
              className="py-[12px] px-[24px] bg-[#ff6258] text-[#fff] border-0 rounded-[9px] font-inherit font-semibold cursor-pointer"
            >
              Try Again
            </button>
          </div>
        )}

        {/* EMPTY ORDERS */}

        {!loading && !error && orders.length === 0 && (
          <div className="text-center py-[65px] px-[25px] bg-[#151515] border border-[#292929] rounded-[20px]">

            <div className="text-[#ff6258] mb-[20px] flex justify-center">
              <ShoppingBag size={45} />
            </div>

            <h2 className="text-[24px] mb-[10px]">No Orders Yet</h2>

            <p className="text-[#999] text-[14px] leading-[1.8] max-w-[480px] mt-0 mx-auto mb-[25px]">
              You haven't purchased any musical instruments yet.
              Explore our collection and find your rhythm!
            </p>

            <button
              onClick={() => navigate("/products")}
              className="py-[12px] px-[24px] bg-[#ff6258] text-[#fff] border-0 rounded-[9px] font-inherit font-semibold cursor-pointer"
            >
              Explore Products
            </button>

          </div>
        )}

        {/* ORDERS LIST */}

        {!loading && !error && orders.length > 0 && (

          <div className="flex flex-col gap-[23px]">

            {orders.map((order) => {
              const statusKey = getStatusClass(
                order.orderStatus || order.status
              );
              const statusColors =
                statusKey === "delivered"
                  ? "text-[#70d6a0] bg-[#14271d] border-[#28543b]"
                  : statusKey === "cancelled"
                  ? "text-[#ff7777] bg-[#301919] border-[#633333]"
                  : statusKey === "shipped" || statusKey === "out-for-delivery"
                  ? "text-[#7fc8ff] bg-[#152534] border-[#304e68]"
                  : "bg-[#29201e] text-[#ffb17c] border-[#594035]";

              return (
              <div
                className="bg-[#151515] border border-[#2d2d2d] rounded-[19px] p-[27px] max-[700px]:p-[19px] transition-all duration-300 hover:border-[#57403e]"
                key={order._id || order.orderId}
              >

                {/* ORDER HEADER */}

                <div className="flex max-[450px]:flex-col justify-between items-center max-[450px]:items-start gap-[15px]">

                  <div>
                    <span className="text-[#888] text-[11px] tracking-[1.2px]">
                      ORDER ID
                    </span>

                    <h3 className="text-[17px] mt-[5px] break-all">
                      #{order.orderId || order._id}
                    </h3>
                  </div>

                  <span
                    className={`py-[8px] px-[15px] rounded-[30px] text-[12px] font-semibold border text-center ${statusColors}`}
                  >
                    {order.orderStatus || order.status || "Pending"}
                  </span>

                </div>

                <div className="h-[1px] bg-[#303030] my-[22px] mx-0"></div>

                {/* PRODUCTS */}

                <div className="flex flex-col gap-[18px]">

                  {(order.items || []).map((item, index) => (

                    <div
                      className="flex items-center gap-[17px]"
                      key={item._id || index}
                    >

                      <div className="w-[75px] h-[75px] max-[450px]:w-[58px] max-[450px]:h-[58px] shrink-0 bg-[#222] border border-[#333] rounded-[12px] text-[#ff6258] flex items-center justify-center overflow-hidden">

                        {item.image || item.productImage ? (
                          <img
                            src={item.image || item.productImage}
                            alt={item.productName || item.name || "Product"}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <Package size={30} />
                        )}

                      </div>

                      <div className="flex-1 min-w-0">

                        <h4 className="text-[15px] max-[450px]:text-[13px] font-semibold mb-[7px] break-all">
                          {item.productName ||
                            item.name ||
                            "Musical Instrument"}
                        </h4>

                        <p className="text-[#999] text-[13px]">
                          Quantity: {item.quantity || 1}
                        </p>

                      </div>

                      <strong className="text-[15px] max-[450px]:text-[12px] text-[#eee]">
                        {formatPrice(
                          (item.price || 0) * (item.quantity || 1)
                        )}
                      </strong>

                    </div>

                  ))}

                </div>

                <div className="h-[1px] bg-[#303030] my-[22px] mx-0"></div>

                {/* ORDER DETAILS */}

                <div className="grid grid-cols-3 max-[700px]:grid-cols-2 max-[450px]:grid-cols-1 gap-[20px]">

                  <div className="flex items-center gap-[12px]">
                    <CalendarDays size={18} className="text-[#ff6258] shrink-0" />

                    <div>
                      <span className="block text-[#888] text-[12px] mb-[5px]">Order Date</span>
                      <p className="text-[#ddd] text-[13px]">{formatDate(order.createdAt)}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-[12px]">
                    <CreditCard size={18} className="text-[#ff6258] shrink-0" />

                    <div>
                      <span className="block text-[#888] text-[12px] mb-[5px]">Payment Status</span>
                      <p className="text-[#ddd] text-[13px]">
                        {(order.orderStatus || order.status) === "Delivered" &&
                        (!order.paymentStatus ||
                          order.paymentStatus === "Pending")
                          ? "Payment Success"
                          : order.paymentStatus || "Pending"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end max-[700px]:items-start gap-[4px]">
                    <span className="block text-[#888] text-[12px] mb-[5px]">Total Amount</span>

                    <strong className="text-[20px] text-[#ff6258]">
                      {formatPrice(order.totalAmount)}
                    </strong>
                  </div>

                </div>

                {/* TRACK BUTTON */}

                <button
                  className="w-full min-h-[53px] mt-[25px] py-0 px-[18px] bg-[#281b1a] border border-[#593532] rounded-[11px] text-[#ff7168] font-inherit text-[14px] font-semibold flex items-center justify-center gap-[10px] cursor-pointer transition-all duration-300 hover:bg-[#ff6258] hover:text-white hover:border-[#ff6258] hover:-translate-y-[2px]"
                  onClick={() => handleTrackOrder(order)}
                >
                  <Truck size={19} />
                  Track My Order
                  <ChevronRight size={19} className="ml-auto" />
                </button>

              </div>
              );
            })}

          </div>

        )}

      </div>

    </div>
  );
}

export default MyOrders;
