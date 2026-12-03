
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

import "../style/pagescss/trackOrders.css";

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
        <div className="tracking-cancelled">
          <h3>Order Cancelled</h3>
          <p>
            {order.cancellationReason ||
              "This order has been cancelled."}
          </p>
        </div>
      );
    }

    return (
      <div className="tracking-progress-card">
        <h2>Delivery Progress</h2>

        <p className="tracking-subtitle">
          Track the journey of your musical instrument.
        </p>

        <div className="tracking-timeline">
          {trackingSteps.map((step, index) => {
            const Icon = step.icon;
            const completed = index <= currentStep;
            const active = index === currentStep;

            return (
              <div
                className={`timeline-step ${
                  completed ? "completed" : ""
                } ${active ? "active" : ""}`}
                key={step.status}
              >
                <div className="timeline-icon">
                  <Icon size={21} />
                </div>

                <div className="timeline-content">
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>

                  {active && (
                    <span className="timeline-current">
                      CURRENT STATUS
                    </span>
                  )}
                </div>

                {index !== trackingSteps.length - 1 && (
                  <div
                    className={`timeline-line ${
                      index < currentStep ? "filled" : ""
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
    <div className="track-orders-page">
      <div className="track-orders-container">

        {/* HEADER */}

        <button
          className="track-back-btn"
          onClick={() => navigate("/profile")}
        >
          <ArrowLeft size={19} />
          Back to Profile
        </button>

        <div className="track-header">
          <div className="track-logo">
            <Music2 size={29} />
          </div>

          <h1>Track Your Orders</h1>

          <p>
            Follow all your Rhythm purchases every step of the way.
          </p>
        </div>

        {/* LOADING */}

        {loading && (
          <div className="track-loading">
            <div className="track-spinner"></div>
            <p>Loading your orders...</p>
          </div>
        )}

        {/* ERROR */}

        {!loading && error && (
          <div className="track-error">
            {error}
          </div>
        )}

        {/* EMPTY ORDERS */}

        {!loading && !error && orders.length === 0 && (
          <div className="tracking-empty">
            <Package size={48} />
            <h2>No Orders Yet</h2>
            <p>
              You haven't placed any orders yet.
              Your purchases will appear here.
            </p>

            <button onClick={() => navigate("/products")}>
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
          <div className="tracking-result">

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
              <h2 className="tracking-orders-count">
                {targetOrderId && displayedOrders.length > 0
                  ? `Order #${targetOrderId}`
                  : `Your Orders (${ordersToRender.length})`}
              </h2>

              {targetOrderId && (
                <button
                  type="button"
                  className="track-back-btn"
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
                  className="tracking-order-wrapper"
                  key={order._id}
                >

                  {/* ORDER SUMMARY */}

                  <div className="tracking-order-card">
                    <div className="tracking-order-header">
                      <div>
                        <span>ORDER ID</span>
                        <h2>
                          #{order.orderId || order._id}
                        </h2>
                      </div>

                      <span
                        className={`tracking-status ${
                          isCancelled ? "cancelled" : ""
                        }`}
                      >
                        {status}
                      </span>
                    </div>

                    <div className="tracking-divider"></div>

                    <div className="tracking-info-grid">
                      <div>
                        <CalendarDays size={19} />
                        <div>
                          <span>Order Date</span>
                          <p>{formatDate(order.createdAt)}</p>
                        </div>
                      </div>

                      <div>
                        <CreditCard size={19} />
                        <div>
                          <span>Payment Status</span>
                          <p>{order.paymentStatus || "Pending"}</p>
                        </div>
                      </div>

                      <div>
                        <Package size={19} />
                        <div>
                          <span>Payment Method</span>
                          <p>{order.paymentMethod || "Not available"}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* DELIVERY TIMELINE */}

                  {renderTimeline(order)}

                  {/* ORDERED PRODUCTS */}

                  <div className="tracking-products-card">
                    <h2>Ordered Products</h2>

                    {(order.items || []).map((item, index) => (
                      <div
                        className="tracking-product"
                        key={item._id || index}
                      >
                        <div className="tracking-product-image">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name || "Product"}
                            />
                          ) : (
                            <Package size={30} />
                          )}
                        </div>

                        <div className="tracking-product-info">
                          <h3>
                            {item.name || "Musical Instrument"}
                          </h3>

                          <p>
                            Quantity: {item.quantity || 1}
                          </p>

                          <p>
                            Price: {formatPrice(item.price)}
                          </p>
                        </div>

                        <strong>
                          {formatPrice(
                            item.itemTotal ??
                              (item.price || 0) * (item.quantity || 1)
                          )}
                        </strong>
                      </div>
                    ))}

                    <div className="tracking-total">
                      <span>Total Amount</span>
                      <strong>
                        {formatPrice(order.totalAmount)}
                      </strong>
                    </div>
                  </div>

                  {/* DELIVERY ADDRESS */}

                  {order.shippingAddress && (
                    <div className="tracking-address-card">
                      <div className="address-icon">
                        <MapPin size={23} />
                      </div>

                      <div>
                        <h3>Delivery Address</h3>

                        <p>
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
