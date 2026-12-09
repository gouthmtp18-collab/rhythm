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
  RefreshCw,
  XCircle,
  RotateCcw,
  X,
  Eye,
  AlertCircle,
  Search,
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

const API_URL = "http://localhost:5000/api";

const cancelReasons = [
  "Ordered by mistake",
  "Found a better price elsewhere",
  "Expected delivery time is too long",
  "Need to change shipping address or phone",
  "Change of mind",
];

const ACTIVE_RETURN_STATUSES = [
  "RETURN_REQUESTED",
  "APPROVED",
  "PICKUP_SCHEDULED",
  "PICKUP_FAILED",
  "PICKED_UP",
  "IN_TRANSIT",
  "RECEIVED_AT_WAREHOUSE",
  "INSPECTED",
  "REFUND_INITIATED",
  "REFUNDED",
];

function MyOrders() {
  const navigate = useNavigate();
  const { showAlert } = useModal();
  const { showToast } = useToast();

  const [orders, setOrders] = useState([]);
  const [myReturns, setMyReturns] = useState([]);
  const [activeView, setActiveView] = useState("orders");
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);
  const [cancelModalOrder, setCancelModalOrder] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelComments, setCancelComments] = useState("");
  const [actionError, setActionError] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();
      if (debouncedSearch.trim()) {
        params.set("search", debouncedSearch.trim());
      }
      if (statusFilter && statusFilter !== "All") {
        params.set("status", statusFilter);
      }
      const query = params.toString();

      const [ordersRes, returnsRes] = await Promise.all([
        authorizedFetch(
          `${API_URL}/orders/my-orders${query ? `?${query}` : ""}`,
          { method: "GET" },
          "user",
          navigate
        ),
        authorizedFetch(
          `${API_URL}/returns/my-returns`,
          { method: "GET" },
          "user",
          navigate
        ),
      ]);

      if (!ordersRes) return;

      const ordersData = await parseJsonResponse(ordersRes);
      if (!ordersRes.ok) {
        throw new Error(ordersData.message || "Unable to load orders");
      }

      setOrders(ordersData.orders || []);

      if (returnsRes && returnsRes.ok) {
        const returnsData = await parseJsonResponse(returnsRes);
        setMyReturns(returnsData.returns || []);
      }
    } catch (err) {
      console.error("Orders Error:", err);
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, navigate, statusFilter]);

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
      year: "numeric",
    });
  };

  const formatPrice = (price) => {
    return `₹${Number(price || 0).toLocaleString("en-IN")}`;
  };

  const handleTrackOrder = (order) => {
    const id = order.orderId || order._id;

    navigate(`/track-orders?orderId=${encodeURIComponent(id)}`);
  };

  const openCancelModal = (order) => {
    setCancelModalOrder(order);
    setCancelReason("");
    setCancelComments("");
    setActionError("");
  };

  const closeCancelModal = () => {
    if (submittingAction) return;
    setCancelModalOrder(null);
    setCancelReason("");
    setCancelComments("");
    setActionError("");
  };

  const handleDownloadInvoice = async (order) => {
    const targetId = order._id || order.orderId;
    if (!targetId) return;
    try {
      setDownloadingId(targetId);
      await downloadPdfBlob(
        `${API_URL}/orders/${targetId}/invoice`,
        `invoice-${order.orderId || targetId}.pdf`,
        "user",
        navigate
      );
      showToast({
        type: "success",
        title: "Invoice Downloaded",
        message: `Downloaded invoice for #${order.orderId || targetId}.`,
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

  const handleConfirmCancel = async (event) => {
    event.preventDefault();
    if (!cancelModalOrder) return;

    const trimmedReason = cancelReason.trim();

    try {
      setSubmittingAction(true);
      setActionError("");

      const response = await authorizedFetch(
        `${API_URL}/orders/${cancelModalOrder._id}/cancel`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reason: trimmedReason,
            comments: cancelComments.trim(),
          }),
        },
        "user",
        navigate
      );
      if (!response) return;

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to cancel order");
      }

      setCancelModalOrder(null);
      setCancelReason("");
      setCancelComments("");
      showToast({
        type: "success",
        title: "Order Cancelled",
        message: `Order #${cancelModalOrder.orderId || cancelModalOrder._id} has been cancelled.`,
      });
      await fetchOrders();
    } catch (err) {
      setActionError(err.message || "Something went wrong");
      showToast({
        type: "error",
        title: "Cancellation Failed",
        message: err.message || "Unable to cancel order",
      });
    } finally {
      setSubmittingAction(false);
    }
  };

  const getProductReturnForOrder = (order, item) => {
    const productId = String(item.product?._id || item.product || "");
    return (order.returnRequests || []).find(
      (ret) => String(ret.productId?._id || ret.productId) === productId
    );
  };

  const isItemEligibleForReturn = (order, item) => {
    if ((order.orderStatus || order.status) !== "Delivered") return false;
    const prod = item.product;
    if (prod && prod.returnable === false) return false;

    const prodId = String(prod?._id || prod || "");
    const hasActive = (order.returnRequests || []).some(
      (ret) =>
        String(ret.productId?._id || ret.productId) === prodId &&
        ACTIVE_RETURN_STATUSES.includes(ret.status)
    );
    if (hasActive) return false;

    const windowDays =
      prod && Number.isFinite(prod.returnWindowDays)
        ? prod.returnWindowDays
        : 7;
    const deliveredRef = order.deliveredAt || order.updatedAt || order.createdAt;
    const maxAgeMs = windowDays * 24 * 60 * 60 * 1000;
    return Date.now() - new Date(deliveredRef).getTime() <= maxAgeMs;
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
              View, track, cancel, or return your Rhythm purchases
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

        {/* TABS: ORDERS VS RETURNS */}

        <div className="flex flex-wrap gap-[12px] mb-[24px]">
          <button
            type="button"
            onClick={() => setActiveView("orders")}
            className={`py-[10px] px-[18px] rounded-[10px] text-[13px] font-semibold border cursor-pointer transition-colors ${
              activeView === "orders"
                ? "bg-[#ff6258] border-[#ff6258] text-white"
                : "bg-[#151515] border-[#2d2d2d] text-[#bbb] hover:border-[#ff6258]"
            }`}
          >
            All Orders ({orders.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveView("returns")}
            className={`py-[10px] px-[18px] rounded-[10px] text-[13px] font-semibold border cursor-pointer transition-colors ${
              activeView === "returns"
                ? "bg-[#ff6258] border-[#ff6258] text-white"
                : "bg-[#151515] border-[#2d2d2d] text-[#bbb] hover:border-[#ff6258]"
            }`}
          >
            Returns &amp; Refunds ({myReturns.length})
          </button>
        </div>

        {/* SEARCH & STATUS FILTER BAR */}
        {activeView === "orders" && (
          <div className="grid grid-cols-[1fr_200px] max-[600px]:grid-cols-1 gap-[12px] mb-[22px]">
            <div className="flex items-center gap-[10px] px-[14px] bg-[#151515] border border-[#2d2d2d] rounded-[12px] text-[#888] focus-within:border-[#ff6258]">
              <Search size={17} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search orders by Order ID, product name, or recipient..."
                className="w-full py-[12px] bg-transparent border-0 outline-none text-white text-[13px] placeholder:text-[#777]"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  aria-label="Clear search"
                  className="bg-transparent border-0 text-[#888] hover:text-white cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-[12px] px-[14px] bg-[#151515] border border-[#2d2d2d] rounded-[12px] text-white text-[13px] outline-none focus:border-[#ff6258]"
            >
              <option value="All">All Statuses</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Pending">Pending</option>
              <option value="Shipped">Shipped</option>
              <option value="Out for Delivery">Out for Delivery</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        )}

        {/* ORDER COUNT */}

        <div className="flex items-center justify-between py-[20px] px-[25px] bg-[#151515] border border-[#292929] rounded-[15px] mb-[25px]">
          <div className="flex items-center gap-[13px] text-[#ff6258]">
            <Package size={22} />
            <span className="text-[#ccc] text-[15px]">
              {activeView === "orders" ? "Total Orders" : "Return Requests"}
            </span>
          </div>

          <strong className="text-[23px] text-[#fff]">
            {activeView === "orders" ? orders.length : myReturns.length}
          </strong>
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

        {/* RETURNS TAB VIEW */}

        {!loading && !error && activeView === "returns" && (
          myReturns.length === 0 ? (
            <div className="text-center py-[60px] px-[25px] bg-[#151515] border border-[#292929] rounded-[20px]">
              <div className="text-[#ff6258] mb-[16px] flex justify-center">
                <RotateCcw size={42} />
              </div>
              <h2 className="text-[22px] mb-[10px]">No Return Requests</h2>
              <p className="text-[#999] text-[14px] max-w-[460px] mx-auto">
                Any product return and refund requests from delivered orders will appear here.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-[18px]">
              {myReturns.map((ret) => (
                <div
                  key={ret._id}
                  className="bg-[#151515] border border-[#2d2d2d] rounded-[18px] p-[24px]"
                >
                  <div className="flex flex-wrap justify-between items-center gap-[12px] pb-[16px] border-b border-[#292929]">
                    <div>
                      <span className="text-[#888] text-[11px] tracking-[1.2px]">
                        RETURN ID
                      </span>
                      <h3 className="text-[17px] font-bold mt-[4px]">
                        {ret.returnId}
                      </h3>
                      <p className="text-[12px] text-[#888] mt-[2px]">
                        Order #{ret.orderId?.orderId} · Requested on {formatDate(ret.createdAt)}
                      </p>
                    </div>

                    <span
                      className={`py-[7px] px-[14px] rounded-[30px] text-[12px] font-semibold border ${
                        ret.status === "REFUNDED"
                          ? "text-[#70d6a0] bg-[#14271d] border-[#28543b]"
                          : ["REJECTED", "PICKUP_FAILED", "RETURN_CANCELLED"].includes(
                              ret.status
                            )
                          ? "text-[#ff7777] bg-[#301919] border-[#633333]"
                          : "bg-[#29201e] text-[#ffb17c] border-[#594035]"
                      }`}
                    >
                      {ret.status.replaceAll("_", " ")}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-[16px] pt-[18px]">
                    <div className="flex items-center gap-[14px] min-w-0">
                      <div className="w-[64px] h-[64px] shrink-0 bg-[#222] border border-[#333] rounded-[10px] overflow-hidden flex items-center justify-center">
                        {ret.productId?.image ? (
                          <img
                            src={ret.productId.image}
                            alt={ret.productId.name}
                            className="w-full h-full object-contain p-[4px]"
                          />
                        ) : (
                          <Package size={24} className="text-[#ff6258]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-[15px] font-semibold">
                          {ret.productId?.name || "Returned Item"}
                        </h4>
                        <p className="text-[12px] text-[#999] mt-[3px]">
                          Reason: {ret.reason}
                        </p>
                        <p className="text-[12px] text-[#ff6258] font-semibold mt-[3px]">
                          Refund: {formatPrice(ret.refundDetails?.amount || ret.refundEligibleAmount)} (
                          {ret.refundDetails?.status || "NOT_INITIATED"})
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/returns/${ret.returnId}`)}
                      className="py-[10px] px-[18px] bg-[#281b1a] border border-[#593532] rounded-[10px] text-[#ff7168] text-[13px] font-semibold cursor-pointer hover:bg-[#ff6258] hover:text-white"
                    >
                      Track Return
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* EMPTY ORDERS */}

        {!loading && !error && activeView === "orders" && orders.length === 0 && (
          <div className="text-center py-[65px] px-[25px] bg-[#151515] border border-[#292929] rounded-[20px]">

            <div className="text-[#ff6258] mb-[20px] flex justify-center">
              <ShoppingBag size={45} />
            </div>

            <h2 className="text-[24px] mb-[10px]">No Orders Yet</h2>

            <p className="text-[#999] text-[14px] leading-[1.8] max-w-[480px] mt-0 mx-auto mb-[25px]">
              You haven&apos;t purchased any musical instruments yet.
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

        {!loading && !error && activeView === "orders" && orders.length > 0 && (

          <div className="flex flex-col gap-[23px]">

            {orders.map((order) => {
              const rawStatus = order.orderStatus || order.status || "Pending";
              const statusKey = getStatusClass(rawStatus);
              const canCancel = ["Pending", "Confirmed"].includes(rawStatus);
              const isIneligibleCancelStage = [
                "Shipped",
                "Out for Delivery",
              ].includes(rawStatus);

              const hasReturnableItem = (order.items || []).some((item) =>
                isItemEligibleForReturn(order, item)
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
                    {rawStatus}
                  </span>

                </div>

                <div className="h-[1px] bg-[#303030] my-[22px] mx-0"></div>

                {/* PRODUCTS */}

                <div className="flex flex-col gap-[18px]">

                  {(order.items || []).map((item, index) => {
                    const itemReturn = getProductReturnForOrder(order, item);
                    const itemCanReturn = isItemEligibleForReturn(order, item);
                    const prodId = String(
                      item.product?._id || item.product || ""
                    );

                    return (
                    <div
                      className="flex flex-wrap items-center gap-[17px]"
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

                        {itemReturn && (
                          <div className="mt-[6px] flex flex-wrap items-center gap-[8px]">
                            <span className="py-[3px] px-[9px] rounded-[20px] text-[11px] bg-[#29201e] border border-[#594035] text-[#ffb17c]">
                              Return: {itemReturn.status.replaceAll("_", " ")}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/returns/${itemReturn.returnId}`)
                              }
                              className="text-[11px] text-[#ff7168] underline bg-transparent border-0 cursor-pointer"
                            >
                              Track {itemReturn.returnId}
                            </button>
                          </div>
                        )}

                      </div>

                      <div className="flex flex-col items-end gap-[6px]">
                        <strong className="text-[15px] max-[450px]:text-[12px] text-[#eee]">
                          {formatPrice(
                            (item.price || 0) * (item.quantity || 1)
                          )}
                        </strong>

                        {itemCanReturn && (
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/returns/request/${order._id}?productId=${encodeURIComponent(
                                  prodId
                                )}`
                              )
                            }
                            className="py-[5px] px-[10px] rounded-[7px] bg-[#1e1e23] border border-[#3a3a42] text-[11px] text-[#eee] cursor-pointer hover:border-[#ff6258] hover:text-[#ff6258]"
                          >
                            Return Item
                          </button>
                        )}
                      </div>

                    </div>
                    );
                  })}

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
                        {rawStatus === "Delivered" &&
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

                {/* CANCELLATION & REFUND INFO */}

                {statusKey === "cancelled" && (
                  <div className="mt-[20px] p-[14px] rounded-[11px] bg-[#261616] border border-[#522b2b] text-[13px] text-[#ff9b9b]">
                    <div className="flex flex-wrap items-center justify-between gap-[8px]">
                      <strong className="text-[#ff7777]">
                        Status:{" "}
                        {order.cancellationDetails?.status?.replaceAll("_", " ") ||
                          "CANCELLED"}
                      </strong>
                      {order.cancellationDetails?.cancelledAt && (
                        <span className="text-[11px] text-[#cc8a8a]">
                          Cancelled on {formatDate(order.cancellationDetails.cancelledAt)}
                        </span>
                      )}
                    </div>
                    {(order.cancellationDetails?.reason ||
                      order.cancellationReason) && (
                      <p className="mt-[6px] text-[12px] text-[#f0b4b4]">
                        Reason:{" "}
                        {order.cancellationDetails?.reason ||
                          order.cancellationReason}
                      </p>
                    )}
                    {order.cancellationDetails?.refund &&
                      order.cancellationDetails.refund.status !== "NOT_REQUIRED" && (
                        <p className="mt-[6px] text-[12px] text-[#ffd6d6]">
                          Refund: {formatPrice(order.cancellationDetails.refund.amount)} ·{" "}
                          {order.cancellationDetails.refund.status}
                          {order.cancellationDetails.refund.refundTransactionId
                            ? ` (Txn: ${order.cancellationDetails.refund.refundTransactionId})`
                            : ""}
                        </p>
                      )}
                  </div>
                )}

                {isIneligibleCancelStage && (
                  <div className="mt-[18px] p-[12px] rounded-[10px] bg-[#1d1a15] border border-[#4a3a24] text-[#f2c46d] text-[12px] flex items-center gap-[9px]">
                    <AlertCircle size={16} className="shrink-0" />
                    <span>
                      Order is already {rawStatus} and cannot be cancelled. Once
                      delivered, eligible items can be returned.
                    </span>
                  </div>
                )}

                {/* TRACK, DETAILS, CANCEL & RETURN ACTIONS */}

                <div className="mt-[25px] flex flex-col gap-[12px]">
                  <div className="grid grid-cols-3 max-[650px]:grid-cols-1 gap-[12px]">
                    <button
                      className="w-full min-h-[50px] py-0 px-[16px] bg-[#281b1a] border border-[#593532] rounded-[11px] text-[#ff7168] font-inherit text-[13px] font-semibold flex items-center justify-center gap-[9px] cursor-pointer transition-all duration-300 hover:bg-[#ff6258] hover:text-white hover:border-[#ff6258]"
                      onClick={() => handleTrackOrder(order)}
                    >
                      <Truck size={18} />
                      Track My Order
                      <ChevronRight size={18} className="ml-auto" />
                    </button>

                    <button
                      type="button"
                      className="w-full min-h-[50px] py-0 px-[16px] bg-[#1a1a1f] border border-[#34343c] rounded-[11px] text-[#e2e2e8] font-inherit text-[13px] font-semibold flex items-center justify-center gap-[9px] cursor-pointer transition-all duration-300 hover:border-[#ff6258] hover:text-[#ff6258]"
                      onClick={() => navigate(`/orders/${order._id}`)}
                    >
                      <Eye size={18} />
                      Order Details
                    </button>

                    <button
                      type="button"
                      disabled={downloadingId === (order._id || order.orderId)}
                      onClick={() => handleDownloadInvoice(order)}
                      className="w-full min-h-[50px] py-0 px-[16px] bg-[#1a1a1f] border border-[#34343c] rounded-[11px] text-[#e2e2e8] font-inherit text-[13px] font-semibold flex items-center justify-center gap-[9px] cursor-pointer transition-all duration-300 hover:border-[#4ade80] hover:text-[#4ade80] disabled:opacity-60"
                    >
                      <FileDown size={18} />
                      {downloadingId === (order._id || order.orderId)
                        ? "Downloading..."
                        : "Invoice PDF"}
                    </button>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      className="w-full min-h-[48px] py-0 px-[18px] bg-[#1e1516] border border-[#4f282a] rounded-[11px] text-[#ff7777] font-inherit text-[13px] font-semibold flex items-center justify-center gap-[9px] cursor-pointer transition-all duration-300 hover:bg-[#3d1c1e] hover:text-white hover:border-[#ff5145]"
                      onClick={() => openCancelModal(order)}
                    >
                      <XCircle size={18} />
                      Cancel Order
                    </button>
                  )}

                  {statusKey === "delivered" && hasReturnableItem && (
                    <button
                      type="button"
                      className="w-full min-h-[48px] py-0 px-[18px] bg-[#1b1b1e] border border-[#3a3a42] rounded-[11px] text-[#e2e2e8] font-inherit text-[13px] font-semibold flex items-center justify-center gap-[9px] cursor-pointer transition-all duration-300 hover:bg-[#2a2a30] hover:text-[#ff6258] hover:border-[#ff6258]"
                      onClick={() => navigate(`/returns/request/${order._id}`)}
                    >
                      <RotateCcw size={18} />
                      Return Product
                    </button>
                  )}
                </div>

              </div>
              );
            })}

          </div>

        )}

      </div>

      {/* CANCEL ORDER MODAL */}

      {cancelModalOrder && (
        <div
          className="fixed inset-0 z-[1000] bg-[rgba(0,0,0,0.78)] flex items-center justify-center p-[20px]"
          onClick={closeCancelModal}
        >
          <div
            className="w-full max-w-[480px] bg-[#151515] border border-[#2f2f35] rounded-[18px] p-[26px] text-[#fff]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-[15px] mb-[16px]">
              <div>
                <p className="text-[#ff6258] text-[11px] font-semibold tracking-[1.5px] uppercase">
                  #{cancelModalOrder.orderId || cancelModalOrder._id}
                </p>

                <h2 className="text-[21px] font-bold mt-[4px]">
                  Cancel Order
                </h2>
              </div>

              <button
                type="button"
                onClick={closeCancelModal}
                disabled={submittingAction}
                aria-label="Close modal"
                className="w-[36px] h-[36px] flex items-center justify-center bg-[#1e1e22] border border-[#333] rounded-[9px] text-[#ccc] cursor-pointer hover:text-white hover:border-[#ff6258]"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-[#999] text-[13px] leading-[1.6] mb-[16px]">
              Reason is optional — choose one below or leave blank to cancel directly.
            </p>

            <form onSubmit={handleConfirmCancel}>
              <div className="flex flex-wrap gap-[8px] mb-[14px]">
                {cancelReasons.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCancelReason(preset)}
                    className={`py-[7px] px-[12px] rounded-[20px] text-[11px] border cursor-pointer transition-colors ${
                      cancelReason === preset
                        ? "bg-[#ff6258] border-[#ff6258] text-white"
                        : "bg-[#1d1d21] border-[#333339] text-[#ccc] hover:border-[#ff6258]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={cancelReason}
                onChange={(event) => setCancelReason(event.target.value)}
                placeholder="Cancellation reason (optional)"
                className="w-full p-[12px] mb-[12px] bg-[#0e0e10] border border-[#333339] rounded-[10px] text-white text-[13px] outline-none focus:border-[#ff6258]"
              />

              <textarea
                rows={2}
                value={cancelComments}
                onChange={(event) => setCancelComments(event.target.value)}
                placeholder="Additional comments (optional)"
                className="w-full p-[12px] bg-[#0e0e10] border border-[#333339] rounded-[10px] text-white text-[13px] outline-none resize-none focus:border-[#ff6258]"
              />

              {actionError && (
                <p className="mt-[10px] text-[#ff7777] text-[12px]">
                  {actionError}
                </p>
              )}

              <div className="flex gap-[12px] mt-[20px]">
                <button
                  type="button"
                  onClick={closeCancelModal}
                  disabled={submittingAction}
                  className="flex-1 min-h-[46px] bg-[#1e1e22] border border-[#333339] rounded-[10px] text-[#ddd] text-[13px] font-semibold cursor-pointer hover:border-[#666]"
                >
                  Keep Order
                </button>

                <button
                  type="submit"
                  disabled={submittingAction}
                  className="flex-1 min-h-[46px] bg-[#ff6258] border-0 rounded-[10px] text-white text-[13px] font-semibold cursor-pointer hover:bg-[#e85046] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submittingAction ? "Cancelling..." : "Confirm Cancel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default MyOrders;
