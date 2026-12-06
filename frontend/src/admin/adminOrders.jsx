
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

  // FETCH ALL ORDERS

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

  // SEARCH AND FILTER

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

  const getStatusBadgeClass = (status) => {
    switch ((status || "").toLowerCase()) {
      case "delivered":
        return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
      case "cancelled":
        return "bg-red-500/15 text-red-400 border-red-500/30";
      case "shipped":
      case "out for delivery":
        return "bg-sky-500/15 text-sky-400 border-sky-500/30";
      case "confirmed":
        return "bg-amber-500/15 text-amber-300 border-amber-500/30";
      default:
        return "bg-zinc-500/15 text-zinc-300 border-zinc-500/30";
    }
  };

  // LOADING

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0d0d0f] p-6 sm:p-8 text-zinc-100">
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-zinc-400">
          <RefreshCw className="animate-spin text-[#ff5145]" size={30} />
          <p>Loading orders...</p>
        </div>
      </div>
    );
  }

  // PAGE

  return (
    <div className="min-h-screen bg-[#0d0d0f] p-4 sm:p-7 lg:p-9 text-zinc-100">
      {/* HEADER */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[2px] text-[#ff5145] uppercase">
            Admin / Orders
          </p>

          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-white">
            Orders Management
          </h1>

          <p className="mt-1 text-sm text-zinc-400">
            Manage customer orders and track deliveries.
          </p>
        </div>

        <button
          onClick={fetchOrders}
          className="inline-flex items-center gap-2 rounded-lg border border-[#34343c] bg-[#1a1a1f] px-4 py-2.5 text-sm font-medium text-white transition hover:border-[#ff5145] cursor-pointer"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="mb-7 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#29292f] bg-[#17171a] p-5">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#ff5145]/12 text-[#ff5145]">
            <ShoppingBag size={22} />
          </div>

          <p className="text-sm text-zinc-400">Total Orders</p>
          <h2 className="mt-1 text-2xl font-bold text-white">
            {orders.length}
          </h2>
        </div>

        <div className="rounded-xl border border-[#29292f] bg-[#17171a] p-5">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#ff5145]/12 text-[#ff5145]">
            <Package size={22} />
          </div>

          <p className="text-sm text-zinc-400">Pending Orders</p>

          <h2 className="mt-1 text-2xl font-bold text-white">
            {orders.filter((order) => getStatus(order) === "Pending").length}
          </h2>
        </div>

        <div className="rounded-xl border border-[#29292f] bg-[#17171a] p-5">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#ff5145]/12 text-[#ff5145]">
            <CreditCard size={22} />
          </div>

          <p className="text-sm text-zinc-400">Delivered Orders</p>

          <h2 className="mt-1 text-2xl font-bold text-white">
            {orders.filter((order) => getStatus(order) === "Delivered").length}
          </h2>
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div className="mb-5 rounded-lg border border-[#713333] bg-[#3d2020] p-4 text-sm text-[#ff9999]">
          {error}
        </div>
      )}

      {/* ORDER TABLE CARD */}
      <div className="rounded-2xl border border-[#2a2a30] bg-[#17171a] p-5 sm:p-6">
        <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">All Orders</h2>
            <p className="text-xs text-zinc-400">
              {filteredOrders.length} orders found
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-1 sm:flex-initial items-center gap-2.5 rounded-lg border border-[#34343c] bg-[#101013] px-3 py-2 text-zinc-400 focus-within:border-[#ff5145]">
              <Search size={18} className="shrink-0" />

              <input
                type="text"
                placeholder="Search order or customer..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="w-full sm:w-52 bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-[#34343c] bg-[#101013] px-3 py-2 text-sm text-white outline-none focus:border-[#ff5145] cursor-pointer"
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
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#2e2e35] text-xs uppercase text-zinc-400">
                <th className="py-3.5 px-3">Order ID</th>
                <th className="py-3.5 px-3">Customer</th>
                <th className="py-3.5 px-3">Date</th>
                <th className="py-3.5 px-3">Payment</th>
                <th className="py-3.5 px-3">Total</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 px-3">Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-11 text-center text-zinc-500">
                    No orders found.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const status = getStatus(order);

                  return (
                    <tr
                      key={order._id}
                      className="border-b border-[#26262c] last:border-b-0 transition hover:bg-[#1f1f24]"
                    >
                      <td className="py-3.5 px-3 font-mono text-xs text-zinc-300">
                        {order.orderId || order._id}
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ff5145]/15 text-xs font-bold text-[#ff5145]">
                            {getCustomerName(order).charAt(0).toUpperCase()}
                          </span>

                          <span className="text-white">
                            {getCustomerName(order)}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-zinc-400">
                        {getOrderDate(order)}
                      </td>

                      <td className="py-3.5 px-3 text-zinc-300">
                        {getPaymentMethod(order)}
                      </td>

                      <td className="py-3.5 px-3 font-semibold text-white">
                        ₹{getOrderTotal(order).toLocaleString("en-IN")}
                      </td>

                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold ${getStatusBadgeClass(
                            status
                          )}`}
                        >
                          {status}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          title="View order"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#34343c] bg-[#222227] text-zinc-200 transition hover:border-[#ff5145] hover:text-[#ff5145] cursor-pointer"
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
          onClick={() => setSelectedOrder(null)}
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 p-5"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-[650px] overflow-y-auto rounded-[14px] border border-[#343438] bg-[#171719] p-6"
          >
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="mb-2 text-xs tracking-[2px] text-[#ff6258]">
                  ORDER DETAILS
                </p>

                <h2 className="text-xl font-bold text-white break-all">
                  {selectedOrder.orderId || selectedOrder._id}
                </h2>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Close modal"
              >
                <X size={22} />
              </button>
            </div>

            {/* CUSTOMER */}
            <div className="border-t border-[#303034] py-5">
              <h3 className="mb-3.5 flex items-center gap-2 text-base font-semibold text-white">
                <User size={18} className="text-[#ff5145]" />
                Customer Details
              </h3>

              <p className="my-2 text-sm text-zinc-400">
                <strong className="text-white">Name:</strong>{" "}
                {getCustomerName(selectedOrder)}
              </p>

              <p className="my-2 text-sm text-zinc-400 break-words">
                <strong className="text-white">Email:</strong>{" "}
                {selectedOrder.user?.email ||
                  selectedOrder.customer?.email ||
                  "N/A"}
              </p>

              <p className="my-2 text-sm text-zinc-400">
                <strong className="text-white">Phone:</strong>{" "}
                {selectedOrder.shippingAddress?.phone || "N/A"}
              </p>
            </div>

            {/* ADDRESS */}
            <div className="border-t border-[#303034] py-5">
              <h3 className="mb-3.5 flex items-center gap-2 text-base font-semibold text-white">
                <MapPin size={18} className="text-[#ff5145]" />
                Delivery Address
              </h3>

              <p className="my-2 text-sm text-zinc-400">
                {selectedOrder.shippingAddress?.address || ""}
              </p>

              <p className="my-2 text-sm text-zinc-400">
                {selectedOrder.shippingAddress?.city || ""},{" "}
                {selectedOrder.shippingAddress?.state || ""} -{" "}
                {selectedOrder.shippingAddress?.pincode || ""}
              </p>
            </div>

            {/* PRODUCTS */}
            <div className="border-t border-[#303034] py-5">
              <h3 className="mb-3.5 flex items-center gap-2 text-base font-semibold text-white">
                <Package size={18} className="text-[#ff5145]" />
                Ordered Products
              </h3>

              {getOrderItems(selectedOrder).map((item, index) => {
                const product = item.product || item.productId || item;

                return (
                  <div
                    key={item._id || index}
                    className="flex justify-between gap-4 border-b border-[#303034] py-3"
                  >
                    <div>
                      <strong className="text-sm text-white">
                        {product?.name || item.name || "Product"}
                      </strong>

                      <p className="mt-1 text-[13px] text-zinc-400">
                        Quantity: {item.quantity || 1}
                      </p>
                    </div>

                    <strong className="text-sm text-white">
                      ₹
                      {Number(
                        item.price || product?.price || 0
                      ).toLocaleString("en-IN")}
                    </strong>
                  </div>
                );
              })}

              <div className="flex justify-between pt-4 text-[17px] text-white">
                <span>Total Amount</span>

                <strong className="text-[#ff6258]">
                  ₹{getOrderTotal(selectedOrder).toLocaleString("en-IN")}
                </strong>
              </div>
            </div>

            {/* PAYMENT */}
            <div className="border-t border-[#303034] py-5">
              <h3 className="mb-3.5 flex items-center gap-2 text-base font-semibold text-white">
                <CreditCard size={18} className="text-[#ff5145]" />
                Payment Information
              </h3>

              <p className="my-2 text-sm text-zinc-400">
                <strong className="text-white">Method:</strong>{" "}
                {getPaymentMethod(selectedOrder)}
              </p>

              <p className="my-2 text-sm text-zinc-400">
                <strong className="text-white">Payment Status:</strong>{" "}
                {selectedOrder.paymentStatus || "Pending"}
              </p>
            </div>

            {/* UPDATE STATUS */}
            <div className="border-t border-[#303034] pt-5">
              <h3 className="mb-3.5 text-base font-semibold text-white">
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
                className="w-full rounded-lg border border-[#34343c] bg-[#101013] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#ff5145] cursor-pointer"
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              {updatingId === selectedOrder._id && (
                <p className="mt-2 text-xs text-zinc-400">
                  Updating status...
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminOrders;
