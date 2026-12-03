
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

import "../style/pagescss/myOrders.css";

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
    <div className="my-orders-page">

      <div className="my-orders-container">

        {/* HEADER */}

        <div className="orders-header">

          <button
            className="orders-back-btn"
            onClick={() => navigate("/profile")}
          >
            <ArrowLeft size={19} />
            Back to Profile
          </button>

          <div className="orders-title">
            <div className="orders-title-icon">
              <ShoppingBag size={27} />
            </div>

            <h1>My Orders</h1>

            <p>
              View and manage all your Rhythm purchases
            </p>
          </div>

          <button
            className="orders-refresh-btn"
            onClick={fetchOrders}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

        </div>

        {/* ORDER COUNT */}

        <div className="orders-summary">
          <div>
            <Package size={22} />
            <span>Total Orders</span>
          </div>

          <strong>{orders.length}</strong>
        </div>

        {/* LOADING */}

        {loading && (
          <div className="orders-message">
            <div className="orders-loader"></div>
            <p>Loading your orders...</p>
          </div>
        )}

        {/* ERROR */}

        {!loading && error && (
          <div className="orders-message orders-error">
            <p>{error}</p>

            <button onClick={fetchOrders}>
              Try Again
            </button>
          </div>
        )}

        {/* EMPTY ORDERS */}

        {!loading && !error && orders.length === 0 && (
          <div className="empty-orders">

            <div className="empty-orders-icon">
              <ShoppingBag size={45} />
            </div>

            <h2>No Orders Yet</h2>

            <p>
              You haven't purchased any musical instruments yet.
              Explore our collection and find your rhythm!
            </p>

            <button
              onClick={() => navigate("/products")}
            >
              Explore Products
            </button>

          </div>
        )}

        {/* ORDERS LIST */}

        {!loading && !error && orders.length > 0 && (

          <div className="orders-list">

            {orders.map((order) => (

              <div
                className="order-card"
                key={order._id || order.orderId}
              >

                {/* ORDER HEADER */}

                <div className="order-card-header">

                  <div>
                    <span className="order-label">
                      ORDER ID
                    </span>

                    <h3>
                      #{order.orderId || order._id}
                    </h3>
                  </div>

                  <span
                    className={`order-status ${getStatusClass(
                      order.orderStatus || order.status
                    )}`}
                  >
                    {order.orderStatus || order.status || "Pending"}
                  </span>

                </div>

                <div className="order-card-divider"></div>

                {/* PRODUCTS */}

                <div className="order-products">

                  {(order.items || []).map((item, index) => (

                    <div
                      className="order-product"
                      key={item._id || index}
                    >

                      <div className="order-product-image">

                        {item.image || item.productImage ? (
                          <img
                            src={item.image || item.productImage}
                            alt={item.productName || item.name || "Product"}
                          />
                        ) : (
                          <Package size={30} />
                        )}

                      </div>

                      <div className="order-product-info">

                        <h4>
                          {item.productName ||
                            item.name ||
                            "Musical Instrument"}
                        </h4>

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

                </div>

                <div className="order-card-divider"></div>

                {/* ORDER DETAILS */}

                <div className="order-details">

                  <div>
                    <CalendarDays size={18} />

                    <div>
                      <span>Order Date</span>
                      <p>{formatDate(order.createdAt)}</p>
                    </div>
                  </div>

                  <div>
                    <CreditCard size={18} />

                    <div>
                      <span>Payment Status</span>
                      <p>{order.paymentStatus || "Pending"}</p>
                    </div>
                  </div>

                  <div className="order-total">
                    <span>Total Amount</span>

                    <strong>
                      {formatPrice(order.totalAmount)}
                    </strong>
                  </div>

                </div>

                {/* TRACK BUTTON */}

                <button
                  className="order-track-btn"
                  onClick={() => handleTrackOrder(order)}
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
