
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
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
  RotateCcw,
  FileDown,
} from "lucide-react";
import {
  authorizedFetch,
  downloadPdfBlob,
  parseJsonResponse,
} from "../context/apiHelper";
import { useModal } from "../context/modalContext";
import { useToast } from "../context/toastContext";
import { useDebounce } from "../hooks/useDebounce";

const API_URL = "http://localhost:5000/api/orders";

const statuses = [
  "Pending",
  "Confirmed",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

const returnStatuses = ["Requested", "Approved", "Rejected"];

function AdminOrders() {
  const navigate = useNavigate();
  const { showAlert } = useModal();
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearchTerm = useDebounce(searchTerm, 350);
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [cancelRefundTxnId, setCancelRefundTxnId] = useState("");
  const [cancelRefundConfirmed, setCancelRefundConfirmed] = useState(false);

  const getToken = () => localStorage.getItem("adminToken");

  const handleDownloadInvoice = async (order) => {
    const targetId = order._id || order.orderId;
    if (!targetId) return;
    try {
      setDownloadingId(targetId);
      await downloadPdfBlob(
        `${API_URL}/${targetId}/invoice`,
        `invoice-${order.orderId || targetId}.pdf`,
        "admin",
        navigate
      );
      showToast({
        type: "success",
        title: "Invoice Downloaded",
        message: `Downloaded invoice-${order.orderId || targetId}.pdf`,
      });
    } catch (err) {
      showAlert({
        type: "error",
        title: "Invoice Error",
        message: err.message || "Unable to download PDF invoice",
      });
    } finally {
      setDownloadingId(null);
    }
  };

  // FETCH ALL ORDERS

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();
      if (debouncedSearchTerm.trim()) {
        params.set("search", debouncedSearchTerm.trim());
      }
      if (statusFilter && statusFilter !== "All") {
        params.set("status", statusFilter);
      }
      const query = params.toString();

      const response = await authorizedFetch(
        `${API_URL}/admin${query ? `?${query}` : ""}`,
        { method: "GET" },
        "admin",
        navigate
      );
      if (!response) return;

      const data = await parseJsonResponse(response);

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
  }, [debouncedSearchTerm, navigate, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // SEARCH AND FILTER

  const filteredOrders = useMemo(() => {
    const term = debouncedSearchTerm.toLowerCase();
    return orders.filter((order) => {
      const customerName =
        order.user?.name ||
        order.customer?.name ||
        order.shippingAddress?.name ||
        "";

      const orderId = order.orderId || order._id || "";

      const matchesSearch =
        !term ||
        String(orderId).toLowerCase().includes(term) ||
        customerName.toLowerCase().includes(term) ||
        String(order.user?.email || "").toLowerCase().includes(term) ||
        (order.items || []).some((item) =>
          String(item.name || "").toLowerCase().includes(term)
        );

      const matchesStatus =
        statusFilter === "All" ||
        order.orderStatus === statusFilter ||
        order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, debouncedSearchTerm, statusFilter]);

  // UPDATE ORDER STATUS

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

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to update status");
      }

      const updatedPaymentStatus =
        data.order?.paymentStatus ||
        (newStatus === "Delivered" ? "Payment Success" : undefined);

      setOrders((previous) =>
        previous.map((order) =>
          order._id === orderId
            ? {
                ...order,
                orderStatus: newStatus,
                status: newStatus,
                paymentStatus: updatedPaymentStatus || order.paymentStatus,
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
              paymentStatus: updatedPaymentStatus || previous.paymentStatus,
            }
          : previous
      );
      showToast({
        type: "success",
        title: "Order Status Updated",
        message: `Order updated to ${newStatus}.`,
      });
    } catch (err) {
      console.error("Update status error:", err);
      showAlert({
        type: "error",
        title: "Status Update Failed",
        message: err.message || "Unable to update order status",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleReturnStatusChange = async (orderId, newReturnStatus) => {
    try {
      setUpdatingId(orderId);

      const response = await fetch(
        `${API_URL}/${orderId}/return-status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify({
            returnStatus: newReturnStatus,
          }),
        }
      );

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to update return status");
      }

      if (data.order) {
        setOrders((previous) =>
          previous.map((order) =>
            order._id === orderId
              ? {
                  ...order,
                  ...data.order,
                  user: order.user,
                }
              : order
          )
        );
        setSelectedOrder((previous) =>
          previous && previous._id === orderId
            ? {
                ...previous,
                ...data.order,
                user: previous.user,
              }
            : previous
        );
      }
    } catch (err) {
      console.error("Update return status error:", err);
      showAlert({
        type: "error",
        title: "Return Update Failed",
        message: err.message || "Unable to update return status",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  // CANCELLED ORDER REFUND ACTIONS

  const handleInitiateCancelRefund = async (orderId) => {
    try {
      setUpdatingId(orderId);
      const response = await fetch(`${API_URL}/${orderId}/cancel/refund-initiate`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({}),
      });
      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data.message || "Unable to initiate refund");
      }
      if (data.order) {
        setOrders((prev) =>
          prev.map((o) => (o._id === orderId ? { ...o, ...data.order, user: o.user } : o))
        );
        setSelectedOrder((prev) =>
          prev && prev._id === orderId ? { ...prev, ...data.order, user: prev.user } : prev
        );
      }
    } catch (err) {
      showAlert({
        type: "error",
        title: "Refund Error",
        message: err.message || "Unable to initiate cancellation refund",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCompleteCancelRefund = async (orderId) => {
    try {
      setUpdatingId(orderId);
      const response = await fetch(`${API_URL}/${orderId}/cancel/refund-complete`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          refundTransactionId: cancelRefundTxnId,
          confirmed: cancelRefundConfirmed,
        }),
      });
      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data.message || "Unable to complete refund");
      }
      if (data.order) {
        setOrders((prev) =>
          prev.map((o) => (o._id === orderId ? { ...o, ...data.order, user: o.user } : o))
        );
        setSelectedOrder((prev) =>
          prev && prev._id === orderId ? { ...prev, ...data.order, user: prev.user } : prev
        );
      }
      setCancelRefundTxnId("");
      setCancelRefundConfirmed(false);
      showToast({
        type: "success",
        title: "Refund Completed",
        message: "Cancellation refund marked as completed.",
      });
    } catch (err) {
      showAlert({
        type: "error",
        title: "Refund Error",
        message: err.message || "Unable to complete cancellation refund",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  // HELPERS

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

  const getStatusClass = (status) => {
    const slug = status.toLowerCase().replaceAll(" ", "-");
    if (slug === "pending") return "bg-[#3b301b] text-[#f2c46d]";
    if (slug === "confirmed") return "bg-[#1d3045] text-[#79baff]";
    if (slug === "shipped" || slug === "out-for-delivery") {
      return "bg-[#252b45] text-[#a9aaff]";
    }
    if (slug === "delivered") return "bg-[#193626] text-[#75db9c]";
    if (slug === "cancelled") return "bg-[#3d2020] text-[#ff7777]";
    return "bg-[#292929] text-[#ddd]";
  };

  // LOADING

  if (loading) {
    return (
      <div className="min-h-screen p-[40px] max-[900px]:p-[25px] max-[550px]:p-[18px] bg-[#0d0d0f] text-[#fff] font-[Arial,Helvetica,sans-serif]">
        <div className="min-h-[60vh] flex items-center justify-center flex-col gap-[15px] text-[#aaa]">
          <RefreshCw className="text-[#ff5145] animate-spin" size={30} />
          <p>Loading orders...</p>
        </div>
      </div>
    );
  }

  // PAGE

  return (
    <div className="min-h-screen p-[40px] max-[900px]:p-[25px] max-[550px]:p-[18px] bg-[#0d0d0f] text-[#fff] font-[Arial,Helvetica,sans-serif]">

      {/* HEADER */}
      <div className="flex max-[550px]:flex-col justify-between items-center max-[550px]:items-start gap-[20px] mb-[35px]">
        <div>
          <p className="text-[#888] text-[14px] mb-[12px]">
            Admin / Orders
          </p>

          <h1 className="text-[32px] max-[550px]:text-[26px] font-bold mb-[10px]">Orders Management</h1>

          <p className="text-[#999]">
            Manage customer orders and track deliveries.
          </p>
        </div>

        <div className="flex flex-wrap gap-[10px]">
          <button
            type="button"
            className="flex items-center gap-[9px] py-[12px] px-[18px] bg-[#1a1a1d] border border-[#303034] rounded-[9px] text-white cursor-pointer hover:border-[#ff5145] hover:text-[#ff5145]"
            onClick={() => navigate("/admin/returns")}
          >
            <RotateCcw size={17} />
            Return Management
          </button>

          <button
            className="flex items-center gap-[9px] py-[12px] px-[18px] bg-[#1a1a1d] border border-[#303034] rounded-[9px] text-white cursor-pointer hover:border-[#ff5145] hover:text-[#ff5145]"
            onClick={fetchOrders}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-3 max-[900px]:grid-cols-1 gap-[22px] mb-[30px]">

        <div className="p-[25px] bg-[#171719] border border-[#29292d] rounded-[13px]">
          <div className="flex items-center justify-center w-[45px] h-[45px] mb-[18px] text-[#ff5145] bg-[#302020] rounded-[10px]">
            <ShoppingBag size={22} />
          </div>

          <p className="text-[#999] mb-[10px]">Total Orders</p>
          <h2 className="text-[27px] font-bold">{orders.length}</h2>
        </div>

        <div className="p-[25px] bg-[#171719] border border-[#29292d] rounded-[13px]">
          <div className="flex items-center justify-center w-[45px] h-[45px] mb-[18px] text-[#ff5145] bg-[#302020] rounded-[10px]">
            <Package size={22} />
          </div>

          <p className="text-[#999] mb-[10px]">Pending Orders</p>

          <h2 className="text-[27px] font-bold">
            {orders.filter(
              (order) => getStatus(order) === "Pending"
            ).length}
          </h2>
        </div>

        <div className="p-[25px] bg-[#171719] border border-[#29292d] rounded-[13px]">
          <div className="flex items-center justify-center w-[45px] h-[45px] mb-[18px] text-[#ff5145] bg-[#302020] rounded-[10px]">
            <CreditCard size={22} />
          </div>

          <p className="text-[#999] mb-[10px]">Delivered Orders</p>

          <h2 className="text-[27px] font-bold">
            {orders.filter(
              (order) => getStatus(order) === "Delivered"
            ).length}
          </h2>
        </div>

      </div>

      {/* ERROR */}
      {error && (
        <div className="mb-[20px] p-[15px] bg-[#3d2020] border border-[#713333] rounded-[8px] text-[#ff9999]">
          {error}
        </div>
      )}

      {/* ORDER TABLE CARD */}
      <div className="bg-[#171719] border border-[#29292d] rounded-[14px] overflow-hidden">

        <div className="flex max-[900px]:flex-col justify-between items-center max-[900px]:items-start gap-[20px] p-[25px] border-b border-[#29292d]">
          <div>
            <h2 className="mb-[7px] text-[20px] font-bold">All Orders</h2>
            <p className="text-[#888] text-[13px]">{filteredOrders.length} orders found</p>
          </div>

          <div className="flex max-[900px]:w-full max-[900px]:flex-wrap max-[550px]:flex-col gap-[12px]">

            <div className="flex max-[900px]:flex-1 max-[550px]:w-full items-center gap-[10px] px-[13px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-[#888]">
              <Search size={18} />

              <input
                type="text"
                placeholder="Search order or customer..."
                value={searchTerm}
                onChange={(event) =>
                  setSearchTerm(event.target.value)
                }
                className="w-[220px] max-[900px]:w-full py-[12px] px-0 bg-transparent border-none outline-none text-white"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
              className="p-[12px] max-[550px]:w-full bg-[#0d0d0f] text-white border border-[#343438] rounded-[8px] outline-none"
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
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left min-w-[850px]">

            <thead>
              <tr>
                <th className="p-[17px] text-[#888] text-[13px] font-medium bg-[#121214]">Order ID</th>
                <th className="p-[17px] text-[#888] text-[13px] font-medium bg-[#121214]">Customer</th>
                <th className="p-[17px] text-[#888] text-[13px] font-medium bg-[#121214]">Date</th>
                <th className="p-[17px] text-[#888] text-[13px] font-medium bg-[#121214]">Payment</th>
                <th className="p-[17px] text-[#888] text-[13px] font-medium bg-[#121214]">Total</th>
                <th className="p-[17px] text-[#888] text-[13px] font-medium bg-[#121214]">Status</th>
                <th className="p-[17px] text-[#888] text-[13px] font-medium bg-[#121214]">Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-[45px] border-t border-[#29292d] text-center text-[#888] text-[14px]">
                    No orders found.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const status = getStatus(order);

                  return (
                    <tr key={order._id}>
                      <td className="py-[18px] px-[17px] border-t border-[#29292d] text-[14px] text-[#ff6258] font-semibold max-w-[150px] [overflow-wrap:anywhere]">
                        {order.orderId || order._id}
                      </td>

                      <td className="py-[18px] px-[17px] border-t border-[#29292d] text-[14px]">
                        <div className="flex items-center gap-[10px]">
                          <span className="flex items-center justify-center w-[33px] h-[33px] bg-[#342020] text-[#ff6258] rounded-full font-bold">
                            {getCustomerName(order)
                              .charAt(0)
                              .toUpperCase()}
                          </span>

                          {getCustomerName(order)}
                        </div>
                      </td>

                      <td className="py-[18px] px-[17px] border-t border-[#29292d] text-[14px]">{getOrderDate(order)}</td>

                      <td className="py-[18px] px-[17px] border-t border-[#29292d] text-[14px]">
                        {getPaymentMethod(order)}
                      </td>

                      <td className="py-[18px] px-[17px] border-t border-[#29292d] text-[14px] font-bold">
                        ₹{getOrderTotal(order).toLocaleString("en-IN")}
                      </td>

                      <td className="py-[18px] px-[17px] border-t border-[#29292d] text-[14px]">
                        <div className="flex flex-col items-start gap-[6px]">
                          <span
                            className={`inline-block py-[7px] px-[11px] rounded-[20px] text-[12px] ${getStatusClass(
                              status
                            )}`}
                          >
                            {status}
                          </span>

                          {(order.returnRequested ||
                            (order.returnStatus &&
                              order.returnStatus !== "Not Requested")) && (
                            <span className="inline-block py-[4px] px-[9px] rounded-[20px] text-[11px] bg-[#2a221d] text-[#ffb17c]">
                              Return: {order.returnStatus || "Requested"}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-[18px] px-[17px] border-t border-[#29292d] text-[14px]">
                        <div className="flex items-center gap-[8px]">
                          <button
                            className="flex items-center justify-center w-[36px] h-[36px] bg-[#252528] border border-[#38383c] rounded-[8px] text-white cursor-pointer hover:text-[#ff5145] hover:border-[#ff5145]"
                            onClick={() => setSelectedOrder(order)}
                            title="View order"
                          >
                            <Eye size={17} />
                          </button>

                          <button
                            type="button"
                            disabled={downloadingId === (order._id || order.orderId)}
                            onClick={() => handleDownloadInvoice(order)}
                            title="Download Invoice PDF"
                            className="flex items-center justify-center w-[36px] h-[36px] bg-[#252528] border border-[#38383c] rounded-[8px] text-white cursor-pointer hover:text-[#4ade80] hover:border-[#4ade80] disabled:opacity-60"
                          >
                            <FileDown size={17} />
                          </button>
                        </div>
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
          className="fixed inset-0 z-[1000] flex justify-center items-center p-[20px] bg-[rgba(0,0,0,0.8)]"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="w-full max-w-[650px] max-h-[90vh] overflow-y-auto p-[25px] bg-[#171719] border border-[#343438] rounded-[14px]"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="flex justify-between items-center mb-[25px]">
              <div>
                <p className="text-[#ff6258] text-[12px] tracking-[2px] mb-[8px]">ORDER DETAILS</p>

                <h2 className="[overflow-wrap:anywhere] text-[22px] font-bold">
                  {selectedOrder.orderId || selectedOrder._id}
                </h2>
              </div>

              <button
                className="bg-transparent border-none text-[#aaa] cursor-pointer"
                onClick={() => setSelectedOrder(null)}
              >
                <X size={22} />
              </button>
            </div>

            {/* CUSTOMER */}
            <div className="py-[20px] border-t border-[#303034]">
              <h3 className="flex items-center gap-[9px] mb-[15px] text-[16px] font-bold">
                <User size={18} className="text-[#ff5145]" />
                Customer Details
              </h3>

              <p className="text-[#aaa] my-[9px] leading-[1.5] [overflow-wrap:anywhere]">
                <strong className="text-white">Name:</strong>{" "}
                {getCustomerName(selectedOrder)}
              </p>

              <p className="text-[#aaa] my-[9px] leading-[1.5] [overflow-wrap:anywhere]">
                <strong className="text-white">Email:</strong>{" "}
                {selectedOrder.user?.email ||
                  selectedOrder.customer?.email ||
                  "N/A"}
              </p>

              <p className="text-[#aaa] my-[9px] leading-[1.5] [overflow-wrap:anywhere]">
                <strong className="text-white">Phone:</strong>{" "}
                {selectedOrder.shippingAddress?.phone || "N/A"}
              </p>
            </div>

            {/* ADDRESS */}
            <div className="py-[20px] border-t border-[#303034]">
              <h3 className="flex items-center gap-[9px] mb-[15px] text-[16px] font-bold">
                <MapPin size={18} className="text-[#ff5145]" />
                Delivery Address
              </h3>

              <p className="text-[#aaa] my-[9px] leading-[1.5] [overflow-wrap:anywhere]">
                {selectedOrder.shippingAddress?.address || ""}
              </p>

              <p className="text-[#aaa] my-[9px] leading-[1.5] [overflow-wrap:anywhere]">
                {selectedOrder.shippingAddress?.city || ""},{" "}
                {selectedOrder.shippingAddress?.state || ""} -{" "}
                {selectedOrder.shippingAddress?.pincode || ""}
              </p>
            </div>

            {/* PRODUCTS */}
            <div className="py-[20px] border-t border-[#303034]">
              <h3 className="flex items-center gap-[9px] mb-[15px] text-[16px] font-bold">
                <Package size={18} className="text-[#ff5145]" />
                Ordered Products
              </h3>

              {getOrderItems(selectedOrder).map((item, index) => {
                const product = item.product || item.productId || item;

                return (
                  <div
                    className="flex justify-between gap-[15px] py-[13px] border-b border-[#303034]"
                    key={item._id || index}
                  >
                    <div>
                      <strong>
                        {product?.name || item.name || "Product"}
                      </strong>

                      <p className="text-[#aaa] my-[9px] leading-[1.5] text-[13px]">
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

              <div className="flex justify-between pt-[18px] text-[17px]">
                <span>Total Amount</span>

                <strong className="text-[#ff6258]">
                  ₹{getOrderTotal(selectedOrder).toLocaleString("en-IN")}
                </strong>
              </div>
            </div>

            {/* PAYMENT */}
            <div className="py-[20px] border-t border-[#303034]">
              <h3 className="flex items-center gap-[9px] mb-[15px] text-[16px] font-bold">
                <CreditCard size={18} className="text-[#ff5145]" />
                Payment Information
              </h3>

              <p className="text-[#aaa] my-[9px] leading-[1.5] [overflow-wrap:anywhere]">
                <strong className="text-white">Method:</strong>{" "}
                {getPaymentMethod(selectedOrder)}
              </p>

              <p className="text-[#aaa] my-[9px] leading-[1.5] [overflow-wrap:anywhere]">
                <strong className="text-white">Payment Status:</strong>{" "}
                {getStatus(selectedOrder) === "Delivered" &&
                (!selectedOrder.paymentStatus ||
                  selectedOrder.paymentStatus === "Pending")
                  ? "Payment Success"
                  : selectedOrder.paymentStatus || "Pending"}
              </p>
            </div>

            {/* UPDATE STATUS */}
            <div className="py-[20px] border-t border-[#303034]">
              <h3 className="flex items-center gap-[9px] mb-[15px] text-[16px] font-bold">
                Update Order Status
              </h3>

              <select
                value={getStatus(selectedOrder)}
                disabled={updatingId === selectedOrder._id}
                onChange={(event) =>
                  handleStatusChange(
                    selectedOrder._id,
                    event.target.value
                  )
                }
                className="w-full p-[12px] bg-[#0d0d0f] text-white border border-[#343438] rounded-[8px] outline-none"
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              {updatingId === selectedOrder._id && (
                <p className="text-[#aaa] my-[9px] leading-[1.5]">Updating status...</p>
              )}
            </div>

            {selectedOrder.cancellationReason && (
              <div className="py-[20px] border-t border-[#303034]">
                <h3 className="flex items-center gap-[9px] mb-[10px] text-[16px] font-bold">
                  Cancellation &amp; Refund Information
                </h3>
                <p className="text-[#ff9b9b] text-[14px]">
                  Reason: {selectedOrder.cancellationReason}
                </p>

                {selectedOrder.cancellationDetails?.refund &&
                  selectedOrder.cancellationDetails.refund.status !== "NOT_REQUIRED" && (
                    <div className="mt-[12px] p-[14px] bg-[#0d0d0f] border border-[#2f2f35] rounded-[10px] text-[13px]">
                      <p className="text-[#ccc]">
                        Refund Status:{" "}
                        <strong className="text-white">
                          {selectedOrder.cancellationDetails.refund.status}
                        </strong>{" "}
                        (₹
                        {Number(
                          selectedOrder.cancellationDetails.refund.amount || 0
                        ).toLocaleString("en-IN")}
                        )
                      </p>

                      {selectedOrder.cancellationDetails.refund.refundTransactionId && (
                        <p className="text-[#75db9c] mt-[4px]">
                          Txn ID:{" "}
                          {selectedOrder.cancellationDetails.refund.refundTransactionId}
                        </p>
                      )}

                      {selectedOrder.cancellationDetails.refund.status === "PENDING" && (
                        <button
                          type="button"
                          disabled={updatingId === selectedOrder._id}
                          onClick={() => handleInitiateCancelRefund(selectedOrder._id)}
                          className="mt-[10px] py-[9px] px-[14px] bg-[#ff5145] border-0 rounded-[8px] text-white text-[12px] font-bold cursor-pointer"
                        >
                          Initiate Refund
                        </button>
                      )}

                      {selectedOrder.cancellationDetails.refund.status === "INITIATED" && (
                        <div className="mt-[12px] flex flex-col gap-[8px]">
                          <input
                            type="text"
                            value={cancelRefundTxnId}
                            onChange={(e) => setCancelRefundTxnId(e.target.value)}
                            placeholder="Verified Refund Transaction ID"
                            className="w-full p-[10px] bg-[#171719] border border-[#343438] rounded-[7px] text-white text-[12px]"
                          />
                          <label className="flex items-center gap-[8px] text-[12px] text-[#ccc]">
                            <input
                              type="checkbox"
                              checked={cancelRefundConfirmed}
                              onChange={(e) => setCancelRefundConfirmed(e.target.checked)}
                              className="accent-[#ff5145]"
                            />
                            <span>Confirm verified refund transfer</span>
                          </label>
                          <button
                            type="button"
                            disabled={updatingId === selectedOrder._id}
                            onClick={() => handleCompleteCancelRefund(selectedOrder._id)}
                            className="py-[9px] px-[14px] bg-[#1d6b43] border-0 rounded-[8px] text-white text-[12px] font-bold cursor-pointer"
                          >
                            Mark Cancellation Refunded
                          </button>
                        </div>
                      )}
                    </div>
                  )}
              </div>
            )}

            {(selectedOrder.returnRequested ||
              (selectedOrder.returnStatus &&
                selectedOrder.returnStatus !== "Not Requested")) && (
              <div className="py-[20px] border-t border-[#303034]">
                <h3 className="flex items-center gap-[9px] mb-[12px] text-[16px] font-bold">
                  Return Request
                </h3>

                <p className="text-[#aaa] my-[9px] leading-[1.5]">
                  <strong className="text-white">Reason:</strong>{" "}
                  {selectedOrder.returnReason || "No reason provided"}
                </p>

                <select
                  value={
                    returnStatuses.includes(selectedOrder.returnStatus)
                      ? selectedOrder.returnStatus
                      : "Requested"
                  }
                  disabled={updatingId === selectedOrder._id}
                  onChange={(event) =>
                    handleReturnStatusChange(
                      selectedOrder._id,
                      event.target.value
                    )
                  }
                  className="w-full mt-[10px] p-[12px] bg-[#0d0d0f] text-white border border-[#343438] rounded-[8px] outline-none"
                >
                  {returnStatuses.map((rStatus) => (
                    <option key={rStatus} value={rStatus}>
                      {rStatus}
                    </option>
                  ))}
                </select>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}

export default AdminOrders;
