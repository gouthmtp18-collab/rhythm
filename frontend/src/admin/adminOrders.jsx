
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Package,
  Eye,
  RefreshCw,
  X,
  ShoppingBag,
  User,
  MapPin,
  CreditCard,
} from "lucide-react";

import "../style/admincss/adminOrders.css";

const API_URL = "http://localhost:5000/api/orders";

const statuses = [
  "Pending",
  "Confirmed",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const getToken = () => localStorage.getItem("adminToken");

  // ========================================
  // FETCH ALL ORDERS
  // ========================================

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = getToken();
      if (!token) {
        throw new Error("Admin token not found. Please login again.");
      }

      const response = await fetch(`${API_URL}/admin`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load orders");
      }

      setOrders(
        Array.isArray(data.orders)
          ? data.orders
          : Array.isArray(data.data)
          ? data.data
          : []
      );
    } catch (err) {
      console.error("Fetch orders error:", err);
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // ========================================
  // SEARCH AND FILTER
  // ========================================

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const customerName =
        order.user?.name ||
        order.customer?.name ||
        order.shippingAddress?.name ||
        "";

      const orderId = order.orderId || order._id || "";

      const matchesSearch =
        String(orderId)
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        customerName
          .toLowerCase()
          .includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "All" ||
        order.orderStatus === statusFilter ||
        order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, searchTerm, statusFilter]);

  // ========================================
  // UPDATE ORDER STATUS
  // ========================================

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      setUpdatingId(orderId);

      const response = await fetch(
        `${API_URL}/${orderId}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update status");
      }

      setOrders((previous) =>
        previous.map((order) =>
          order._id === orderId
            ? {
                ...order,
                orderStatus: newStatus,
                status: newStatus,
              }
            : order
        )
      );

      setSelectedOrder((previous) =>
        previous && previous._id === orderId
          ? {
              ...previous,
              orderStatus: newStatus,
              status: newStatus,
            }
          : previous
      );
    } catch (err) {
      console.error("Update status error:", err);
      alert(err.message || "Unable to update order status");
    } finally {
      setUpdatingId(null);
    }
  };

  // ========================================
  // HELPERS
  // ========================================

  const getStatus = (order) =>
    order.orderStatus || order.status || "Pending";

  const getCustomerName = (order) =>
    order.user?.name ||
    order.customer?.name ||
    order.shippingAddress?.name ||
    "Customer";

  const getOrderTotal = (order) =>
    Number(
      order.totalAmount ??
      order.total ??
      order.amount ??
      0
    );

  const getOrderDate = (order) => {
    const date = order.createdAt || order.date;

    return date
      ? new Date(date).toLocaleDateString("en-IN")
      : "N/A";
  };

  const getOrderItems = (order) =>
    order.items || order.products || [];

  const getPaymentMethod = (order) =>
    order.paymentMethod || "N/A";

  const getStatusClass = (status) =>
    status.toLowerCase().replaceAll(" ", "-");

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return (
      <div className="admin-orders-page">
        <div className="admin-orders-loading">
          <RefreshCw className="admin-orders-spinner" size={30} />
          <p>Loading orders...</p>
        </div>
      </div>
    );
  }

  // ========================================
  // PAGE
  // ========================================

  return (
    <div className="admin-orders-page">

      {/* HEADER */}
      <div className="admin-orders-header">
        <div>
          <p className="admin-orders-breadcrumb">
            Admin / Orders
          </p>

          <h1>Orders Management</h1>

          <p className="admin-orders-subtitle">
            Manage customer orders and track deliveries.
          </p>
        </div>

        <button
          className="admin-orders-refresh"
          onClick={fetchOrders}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="admin-orders-stats">

        <div className="admin-orders-stat-card">
          <div className="admin-orders-stat-icon">
            <ShoppingBag size={22} />
          </div>

          <p>Total Orders</p>
          <h2>{orders.length}</h2>
        </div>

        <div className="admin-orders-stat-card">
          <div className="admin-orders-stat-icon">
            <Package size={22} />
          </div>

          <p>Pending Orders</p>

          <h2>
            {orders.filter(
              (order) => getStatus(order) === "Pending"
            ).length}
          </h2>
        </div>

        <div className="admin-orders-stat-card">
          <div className="admin-orders-stat-icon">
            <CreditCard size={22} />
          </div>

          <p>Delivered Orders</p>

          <h2>
            {orders.filter(
              (order) => getStatus(order) === "Delivered"
            ).length}
          </h2>
        </div>

      </div>

      {/* ERROR */}
      {error && (
        <div className="admin-orders-error">
          {error}
        </div>
      )}

      {/* ORDER TABLE CARD */}
      <div className="admin-orders-card">

        <div className="admin-orders-toolbar">
          <div>
            <h2>All Orders</h2>
            <p>{filteredOrders.length} orders found</p>
          </div>

          <div className="admin-orders-controls">

            <div className="admin-orders-search">
              <Search size={18} />

              <input
                type="text"
                placeholder="Search order or customer..."
                value={searchTerm}
                onChange={(event) =>
                  setSearchTerm(event.target.value)
                }
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="All">All Status</option>

              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

          </div>
        </div>

        {/* TABLE */}
        <div className="admin-orders-table-wrapper">
          <table className="admin-orders-table">

            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Payment</th>
                <th>Total</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="admin-orders-empty">
                    No orders found.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const status = getStatus(order);

                  return (
                    <tr key={order._id}>
                      <td className="admin-orders-id">
                        {order.orderId || order._id}
                      </td>

                      <td>
                        <div className="admin-orders-customer">
                          <span className="admin-orders-avatar">
                            {getCustomerName(order)
                              .charAt(0)
                              .toUpperCase()}
                          </span>

                          {getCustomerName(order)}
                        </div>
                      </td>

                      <td>{getOrderDate(order)}</td>

                      <td>
                        {getPaymentMethod(order)}
                      </td>

                      <td className="admin-orders-amount">
                        ₹{getOrderTotal(order).toLocaleString("en-IN")}
                      </td>

                      <td>
                        <span
                          className={`admin-orders-status ${getStatusClass(
                            status
                          )}`}
                        >
                          {status}
                        </span>
                      </td>

                      <td>
                        <button
                          className="admin-orders-view"
                          onClick={() => setSelectedOrder(order)}
                          title="View order"
                        >
                          <Eye size={17} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

          </table>
        </div>
      </div>

      {/* ORDER DETAILS MODAL */}
      {selectedOrder && (
        <div
          className="admin-orders-modal-overlay"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="admin-orders-modal"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="admin-orders-modal-header">
              <div>
                <p>ORDER DETAILS</p>

                <h2>
                  {selectedOrder.orderId ||
  selectedOrder._id}
                </h2>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
              >
                <X size={22} />
              </button>
            </div>

            {/* CUSTOMER */}
            <div className="admin-orders-modal-section">
              <h3>
                <User size={18} />
                Customer Details
              </h3>

              <p>
                <strong>Name:</strong>{" "}
                {getCustomerName(selectedOrder)}
              </p>

              <p>
                <strong>Email:</strong>{" "}
                {selectedOrder.user?.email ||
                  selectedOrder.customer?.email ||
                  "N/A"}
              </p>

              <p>
                <strong>Phone:</strong>{" "}
                {selectedOrder.shippingAddress?.phone || "N/A"}
              </p>
            </div>

            {/* ADDRESS */}
            <div className="admin-orders-modal-section">
              <h3>
                <MapPin size={18} />
                Delivery Address
              </h3>

              <p>
                {selectedOrder.shippingAddress?.address || ""}
              </p>

              <p>
                {selectedOrder.shippingAddress?.city || ""},{" "}
                {selectedOrder.shippingAddress?.state || ""} -{" "}
                {selectedOrder.shippingAddress?.pincode || ""}
              </p>
            </div>

            {/* PRODUCTS */}
            <div className="admin-orders-modal-section">
              <h3>
                <Package size={18} />
                Ordered Products
              </h3>

              {getOrderItems(selectedOrder).map((item, index) => {
                const product = item.product || item.productId || item;

                return (
                  <div
                    className="admin-orders-modal-product"
                    key={item._id || index}
                  >
                    <div>
                      <strong>
                        {product?.name || item.name || "Product"}
                      </strong>

                      <p>
                        Quantity: {item.quantity || 1}
                      </p>
                    </div>

                    <strong>
                      ₹
                      {Number(
                        item.price || product?.price || 0
                      ).toLocaleString("en-IN")}
                    </strong>
                  </div>
                );
              })}

              <div className="admin-orders-modal-total">
                <span>Total Amount</span>

                <strong>
                  ₹{getOrderTotal(selectedOrder).toLocaleString("en-IN")}
                </strong>
              </div>
            </div>

            {/* PAYMENT */}
            <div className="admin-orders-modal-section">
              <h3>
                <CreditCard size={18} />
                Payment Information
              </h3>

              <p>
                <strong>Method:</strong>{" "}
                {getPaymentMethod(selectedOrder)}
              </p>

              <p>
                <strong>Payment Status:</strong>{" "}
                {selectedOrder.paymentStatus || "Pending"}
              </p>
            </div>

            {/* UPDATE STATUS */}
            <div className="admin-orders-modal-section">
              <h3>Update Order Status</h3>

              <select
                value={getStatus(selectedOrder)}
                disabled={updatingId === selectedOrder._id}
                onChange={(event) =>
                  handleStatusChange(
                    selectedOrder._id,
                    event.target.value
                  )
                }
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              {updatingId === selectedOrder._id && (
                <p>Updating status...</p>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default AdminOrders;
