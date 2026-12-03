
import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  ArrowLeft,
  Search,
  Package,
  CheckCircle2,
  Truck,
  MapPin,
  CalendarDays,
  CreditCard,
  Clock,
  Music2
} from "lucide-react";

import "../style/pagescss/trackOrders.css";

const API_URL = "http://localhost:5000/api";

const trackingSteps = [
  {
    title: "Order Placed",
    description: "Your order has been successfully placed.",
    icon: Package,
    status: "placed"
  },
  {
    title: "Order Confirmed",
    description: "Your order has been confirmed.",
    icon: CheckCircle2,
    status: "confirmed"
  },
  {
    title: "Packed",
    description: "Your musical instrument has been packed.",
    icon: Package,
    status: "packed"
  },
  {
    title: "Shipped",
    description: "Your order has been shipped.",
    icon: Truck,
    status: "shipped"
  },
  {
    title: "Out for Delivery",
    description: "Your order is on its way to you.",
    icon: MapPin,
    status: "out for delivery"
  },
  {
    title: "Delivered",
    description: "Your order has been delivered.",
    icon: CheckCircle2,
    status: "delivered"
  }
];

function TrackOrders() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [orderId, setOrderId] = useState(
    searchParams.get("orderId") || ""
  );

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const initialId = searchParams.get("orderId");

    if (initialId) {
      trackOrder(initialId);
    }
  }, []);

  const trackOrder = async (id = orderId) => {
    const cleanId = id.trim();

    if (!cleanId) {
      setError("Please enter your Order ID");
      return;
    }

    const token = localStorage.getItem("rhythm-token");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setOrder(null);

      const response = await fetch(
        `${API_URL}/orders/track/${encodeURIComponent(cleanId)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Order not found"
        );
      }

      setOrder(data.order);

    } catch (err) {
      console.error("Track Order Error:", err);
      setError(err.message || "Unable to track order");
    } finally {
      setLoading(false);
    }
  };

  const getCurrentStep = (status) => {
    const normalized = (status || "processing").toLowerCase();

    if (normalized === "cancelled") return -1;

    const index = trackingSteps.findIndex(
      (step) => step.status === normalized
    );

    // Support a general Processing status.
    if (normalized === "processing") return 1;

    return index >= 0 ? index : 0;
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  };

  const formatPrice = (price) => {
    return `₹${Number(price || 0).toLocaleString("en-IN")}`;
  };

  const currentStep = order
    ? getCurrentStep(order.status)
    : 0;

  const isCancelled = order?.status?.toLowerCase() === "cancelled";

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

          <h1>Track Your Order</h1>

          <p>
            Follow your Rhythm purchase every step of the way.
          </p>

        </div>

        {/* SEARCH */}

        <div className="track-search-card">

          <label htmlFor="orderSearch">
            Enter Your Order ID
          </label>

          <div className="track-search-input">

            <Search size={21} />

            <input
              id="orderSearch"
              type="text"
              placeholder="Example: RHYTHM123456"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  trackOrder();
                }
              }}
            />

            <button
              onClick={() => trackOrder()}
              disabled={loading}
            >
              {loading ? "Searching..." : "Track Order"}
            </button>

          </div>

          {error && (
            <p className="track-error">{error}</p>
          )}

        </div>

        {/* LOADING */}

        {loading && (
          <div className="track-loading">
            <div className="track-spinner"></div>
            <p>Finding your order...</p>
          </div>
        )}

        {/* ORDER RESULT */}

        {!loading && order && (

          <div className="tracking-result">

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
                  {order.status || "Processing"}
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
                  <Clock size={19} />

                  <div>
                    <span>Expected Delivery</span>

                    <p>
                      {formatDate(
                        order.tracking?.estimatedDelivery ||
                        order.estimatedDelivery
                      )}
                    </p>
                  </div>
                </div>

              </div>

            </div>

            {/* TRACKING TIMELINE */}

            {isCancelled ? (

              <div className="tracking-cancelled">
                <h3>Order Cancelled</h3>
                <p>
                  This order has been cancelled.
                </p>
              </div>

            ) : (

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
                          ></div>
                        )}

                      </div>

                    );

                  })}

                </div>

              </div>

            )}

            {/* PRODUCTS */}

            <div className="tracking-products-card">

              <h2>Ordered Products</h2>

              {(order.items || []).map((item, index) => (

                <div
                  className="tracking-product"
                  key={item._id || index}
                >

                  <div className="tracking-product-image">

                    {item.image || item.productImage ? (
                      <img
                        src={item.image || item.productImage}
                        alt={item.productName || item.name || "Product"}
                      />
                    ) : (
                      <Package size={30} />
                    )}

                  </div>

                  <div className="tracking-product-info">

                    <h3>
                      {item.productName ||
                        item.name ||
                        "Musical Instrument"}
                    </h3>

                    <p>
                      Quantity: {item.quantity || 1}
                    </p>

                  </div>

                  <strong>
                    {formatPrice(
                      (item.price || 0) * (item.quantity || 1)
                    )}
                  </strong>

                </div>

              ))}

              <div className="tracking-total">
                <span>Total Amount</span>
                <strong>{formatPrice(order.totalAmount)}</strong>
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
                    {typeof order.shippingAddress === "string"
                      ? order.shippingAddress
                      : [
                          order.shippingAddress.name,
                          order.shippingAddress.address,
                          order.shippingAddress.city,
                          order.shippingAddress.state,
                          order.shippingAddress.postalCode,
                          order.shippingAddress.phone
                        ]
                          .filter(Boolean)
                          .join(", ")}
                  </p>
                </div>

              </div>

            )}

          </div>

        )}

      </div>

    </div>
  );
}

export default TrackOrders;
