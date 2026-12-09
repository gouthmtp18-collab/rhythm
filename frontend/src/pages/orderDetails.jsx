import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Package,
  MapPin,
  CreditCard,
  CalendarDays,
  Truck,
  XCircle,
  RotateCcw,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
  X,
  RefreshCw,
  FileDown,
} from "lucide-react";
import {
  authorizedFetch,
  downloadPdfBlob,
  parseJsonResponse,
} from "../context/apiHelper";
import { useModal } from "../context/modalContext";
import { useToast } from "../context/toastContext";

const API_URL = "http://localhost:5000/api";

const cancelReasons = [
  "Ordered by mistake",
  "Found a better price elsewhere",
  "Expected delivery time is too long",
  "Need to change shipping address or phone",
  "Change of mind",
];

const CANCELLATION_STEPS = [
  { key: "CANCELLATION_REQUESTED", label: "Cancellation Requested" },
  { key: "CANCELLED", label: "Order Cancelled" },
  { key: "REFUND_INITIATED", label: "Refund Initiated" },
  { key: "REFUNDED", label: "Refund Completed" },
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

function OrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showAlert } = useModal();
  const { showToast } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelComments, setCancelComments] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);
  const [renderedAt] = useState(() => Date.now());

  const fetchOrder = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await authorizedFetch(
        `${API_URL}/orders/${id}`,
        { method: "GET" },
        "user",
        navigate
      );
      if (!response) return;

      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data.message || "Unable to load order details");
      }

      setOrder(data.order);
    } catch (err) {
      setError(err.message || "Failed to load order");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const formatDateTime = (value) => {
    if (!value) return "—";
    return new Date(value).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatPrice = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  const getProductRefId = (item) =>
    String(item.product?._id || item.product || "");

  const getActiveReturnForProduct = (productId) => {
    const returns = order?.returnRequests || [];
    return returns.find(
      (ret) =>
        String(ret.productId?._id || ret.productId) === String(productId) &&
        ACTIVE_RETURN_STATUSES.includes(ret.status)
    );
  };

  const getLatestReturnForProduct = (productId) => {
    const returns = order?.returnRequests || [];
    return returns.find(
      (ret) => String(ret.productId?._id || ret.productId) === String(productId)
    );
  };

  const getReturnEligibility = (item) => {
    if (!order || order.orderStatus !== "Delivered") {
      return { eligible: false, message: "Available after delivery" };
    }

    const prod = item.product;
    if (prod && prod.returnable === false) {
      return { eligible: false, message: "Non-returnable item" };
    }

    const windowDays =
      prod && Number.isFinite(prod.returnWindowDays)
        ? prod.returnWindowDays
        : 7;

    const deliveredRef = order.deliveredAt || order.updatedAt || order.createdAt;
    const deadline = new Date(
      new Date(deliveredRef).getTime() + windowDays * 24 * 60 * 60 * 1000
    );

    if (renderedAt > deadline.getTime()) {
      return {
        eligible: false,
        message: `Return window (${windowDays} days) expired on ${deadline.toLocaleDateString("en-IN")}`,
      };
    }

    const daysLeft = Math.max(
      1,
      Math.ceil((deadline.getTime() - renderedAt) / (24 * 60 * 60 * 1000))
    );

    return {
      eligible: true,
      message: `${daysLeft} day${daysLeft === 1 ? "" : "s"} left to return (${windowDays}-day policy)`,
    };
  };

  const handleDownloadInvoice = async () => {
    if (!order) return;
    try {
      setDownloadingInvoice(true);
      await downloadPdfBlob(
        `${API_URL}/orders/${order._id}/invoice`,
        `invoice-${order.orderId || order._id}.pdf`,
        "user",
        navigate
      );
      showToast({
        type: "success",
        title: "Invoice Downloaded",
        message: `Downloaded invoice for #${order.orderId || order._id}.`,
      });
    } catch (err) {
      showAlert({
        type: "error",
        title: "Invoice Error",
        message: err.message || "Unable to download PDF invoice",
      });
    } finally {
      setDownloadingInvoice(false);
    }
  };

  const handleCancelOrder = async (event) => {
    event.preventDefault();
    if (!order) return;

    try {
      setCancelling(true);
      setCancelError("");

      const response = await authorizedFetch(
        `${API_URL}/orders/${order._id}/cancel`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reason: cancelReason.trim(),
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

      setCancelModalOpen(false);
      setCancelReason("");
      setCancelComments("");
      showToast({
        type: "success",
        title: "Order Cancelled",
        message: `Order #${order.orderId || order._id} has been cancelled.`,
      });
      await fetchOrder();
    } catch (err) {
      setCancelError(err.message || "Failed to cancel order");
      showToast({
        type: "error",
        title: "Cancellation Failed",
        message: err.message || "Failed to cancel order",
      });
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080808] text-white flex flex-col items-center justify-center gap-[16px] font-['Poppins',sans-serif]">
        <RefreshCw className="text-[#ff6258] animate-spin" size={34} />
        <p className="text-[#aaa] text-[14px]">Loading order details...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-[#080808] text-white flex flex-col items-center justify-center gap-[16px] p-[24px] font-['Poppins',sans-serif]">
        <AlertCircle size={44} className="text-[#ff6258]" />
        <h2 className="text-[22px] font-bold">{error || "Order not found"}</h2>
        <button
          type="button"
          onClick={() => navigate("/my-orders")}
          className="py-[11px] px-[22px] bg-[#ff6258] text-white rounded-[9px] text-[13px] font-semibold cursor-pointer border-0"
        >
          Back to My Orders
        </button>
      </div>
    );
  }

  const orderStatus = order.orderStatus || "Pending";
  const canCancel = ["Pending", "Confirmed"].includes(orderStatus);
  const isIneligibleCancelStage = ["Shipped", "Out for Delivery"].includes(
    orderStatus
  );
  const isCancelled = orderStatus === "Cancelled";

  const paymentDisplay =
    orderStatus === "Delivered" &&
    (!order.paymentStatus || order.paymentStatus === "Pending")
      ? "Payment Success"
      : order.paymentStatus || "Pending";

  const cancellationStatus = order.cancellationDetails?.status || "NONE";
  const cancellationStepIndex = Math.max(
    CANCELLATION_STEPS.findIndex((s) => s.key === cancellationStatus),
    isCancelled ? 1 : -1
  );

  return (
    <div className="min-h-screen bg-[#080808] text-white py-[50px] px-[20px] pb-[80px] font-['Poppins',sans-serif]">
      <div className="max-w-[1050px] mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-[14px] mb-[28px]">
          <button
            type="button"
            onClick={() => navigate("/my-orders")}
            className="inline-flex items-center gap-[9px] bg-[#1b1b1b] border border-[#333] rounded-[9px] py-[11px] px-[17px] text-[#ddd] text-[13px] cursor-pointer hover:border-[#ff6258] hover:text-[#ff6258]"
          >
            <ArrowLeft size={18} />
            Back to My Orders
          </button>

          <div className="flex flex-wrap items-center gap-[10px]">
            <button
              type="button"
              disabled={downloadingInvoice}
              onClick={handleDownloadInvoice}
              className="inline-flex items-center gap-[8px] bg-[#1a1a1f] border border-[#34343c] rounded-[9px] py-[11px] px-[16px] text-[#e2e2e8] text-[13px] font-semibold cursor-pointer hover:border-[#4ade80] hover:text-[#4ade80] disabled:opacity-60"
            >
              <FileDown size={17} />
              {downloadingInvoice ? "Downloading..." : "Download Invoice (PDF)"}
            </button>

            <button
              type="button"
              onClick={() =>
                navigate(
                  `/track-orders?orderId=${encodeURIComponent(
                    order.orderId || order._id
                  )}`
                )
              }
              className="inline-flex items-center gap-[9px] bg-[#281b1a] border border-[#593532] rounded-[9px] py-[11px] px-[18px] text-[#ff7168] text-[13px] font-semibold cursor-pointer hover:bg-[#ff6258] hover:text-white"
            >
              <Truck size={17} />
              Track Delivery
            </button>
          </div>
        </div>

        {/* ORDER SUMMARY HEADER */}
        <div className="bg-[#151515] border border-[#2d2d2d] rounded-[18px] p-[26px] mb-[24px]">
          <div className="flex flex-wrap items-center justify-between gap-[15px] pb-[20px] border-b border-[#2a2a2e]">
            <div>
              <p className="text-[#888] text-[11px] tracking-[1.4px]">ORDER ID</p>
              <h1 className="text-[22px] max-[550px]:text-[18px] font-bold mt-[4px] break-all">
                #{order.orderId || order._id}
              </h1>
            </div>

            <span
              className={`py-[8px] px-[16px] rounded-[30px] text-[12px] font-semibold border ${
                orderStatus === "Delivered"
                  ? "text-[#70d6a0] bg-[#14271d] border-[#28543b]"
                  : isCancelled
                  ? "text-[#ff7777] bg-[#301919] border-[#633333]"
                  : "bg-[#29201e] text-[#ffb17c] border-[#594035]"
              }`}
            >
              {orderStatus}
            </span>
          </div>

          <div className="grid grid-cols-4 max-[800px]:grid-cols-2 max-[480px]:grid-cols-1 gap-[18px] pt-[20px]">
            <div>
              <span className="text-[#888] text-[11px] flex items-center gap-[6px]">
                <CalendarDays size={14} className="text-[#ff6258]" />
                Placed On
              </span>
              <p className="text-[13px] text-[#e5e5e5] mt-[5px]">
                {formatDateTime(order.createdAt)}
              </p>
            </div>

            <div>
              <span className="text-[#888] text-[11px] flex items-center gap-[6px]">
                <CreditCard size={14} className="text-[#ff6258]" />
                Payment Method
              </span>
              <p className="text-[13px] text-[#e5e5e5] mt-[5px]">
                {order.paymentMethod || "COD"}
              </p>
            </div>

            <div>
              <span className="text-[#888] text-[11px] flex items-center gap-[6px]">
                <ShieldCheck size={14} className="text-[#ff6258]" />
                Payment Status
              </span>
              <p className="text-[13px] text-[#e5e5e5] mt-[5px]">
                {paymentDisplay}
              </p>
            </div>

            <div>
              <span className="text-[#888] text-[11px]">Order Total</span>
              <p className="text-[18px] font-bold text-[#ff6258] mt-[3px]">
                {formatPrice(order.totalAmount)}
              </p>
            </div>
          </div>

          {/* CANCELLATION ELIGIBILITY BANNER OR BUTTON */}
          {canCancel && (
            <div className="mt-[22px] pt-[20px] border-t border-[#2a2a2e] flex flex-wrap items-center justify-between gap-[14px]">
              <p className="text-[13px] text-[#aaa]">
                Order hasn&apos;t shipped yet. You can cancel before dispatch.
              </p>
              <button
                type="button"
                onClick={() => setCancelModalOpen(true)}
                className="inline-flex items-center gap-[8px] py-[11px] px-[18px] bg-[#2a1718] border border-[#5c2c2f] rounded-[10px] text-[#ff7777] text-[13px] font-semibold cursor-pointer hover:bg-[#ff5145] hover:text-white"
              >
                <XCircle size={17} />
                Cancel Order
              </button>
            </div>
          )}

          {isIneligibleCancelStage && (
            <div className="mt-[22px] p-[14px] rounded-[10px] bg-[#1e1b18] border border-[#4a3a26] text-[13px] text-[#f2c46d] flex items-start gap-[10px]">
              <AlertCircle size={18} className="shrink-0 mt-[2px]" />
              <span>
                This order is currently <strong>{orderStatus}</strong> and can no
                longer be cancelled. Once delivered, you can request a return
                from this page or My Orders if eligible.
              </span>
            </div>
          )}
        </div>

        {/* CANCELLATION & REFUND WORKFLOW */}
        {isCancelled && (
          <div className="bg-[#151515] border border-[#4c2828] rounded-[18px] p-[26px] mb-[24px]">
            <h2 className="text-[18px] font-bold text-[#ff7777] mb-[8px]">
              Cancellation &amp; Refund Status
            </h2>
            <p className="text-[13px] text-[#bbb] mb-[18px]">
              Reason: {order.cancellationDetails?.reason || order.cancellationReason || "Cancelled"}
              {order.cancellationDetails?.comments
                ? ` — ${order.cancellationDetails.comments}`
                : ""}
            </p>

            {/* STEPPER */}
            <div className="grid grid-cols-4 max-[680px]:grid-cols-2 gap-[12px] mb-[20px]">
              {CANCELLATION_STEPS.map((stepItem, idx) => {
                const isNotRequiredRefund =
                  order.cancellationDetails?.refund?.status === "NOT_REQUIRED" &&
                  idx >= 2;
                const reached = !isNotRequiredRefund && idx <= cancellationStepIndex;

                return (
                  <div
                    key={stepItem.key}
                    className={`p-[12px] rounded-[10px] border text-[12px] ${
                      reached
                        ? "bg-[#1a2b22] border-[#2e6545] text-[#70d6a0]"
                        : "bg-[#111113] border-[#29292e] text-[#666]"
                    }`}
                  >
                    <div className="flex items-center gap-[6px] font-semibold">
                      {reached ? <CheckCircle2 size={15} /> : <Clock size={15} />}
                      <span>{stepItem.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {order.cancellationDetails?.refund && (
              <div className="bg-[#101012] border border-[#2a2a2f] rounded-[12px] p-[16px] grid grid-cols-4 max-[700px]:grid-cols-2 gap-[14px] text-[12px]">
                <div>
                  <span className="text-[#888] block">Refund Status</span>
                  <strong className="text-white mt-[4px] block">
                    {order.cancellationDetails.refund.status}
                  </strong>
                </div>
                <div>
                  <span className="text-[#888] block">Refund Amount</span>
                  <strong className="text-[#ff6258] mt-[4px] block">
                    {formatPrice(order.cancellationDetails.refund.amount)}
                  </strong>
                </div>
                <div>
                  <span className="text-[#888] block">Transaction ID</span>
                  <strong className="text-white mt-[4px] block break-all">
                    {order.cancellationDetails.refund.refundTransactionId || "Pending verification"}
                  </strong>
                </div>
                <div>
                  <span className="text-[#888] block">Refund Date</span>
                  <strong className="text-white mt-[4px] block">
                    {order.cancellationDetails.refund.refundedAt
                      ? formatDateTime(order.cancellationDetails.refund.refundedAt)
                      : "Pending"}
                  </strong>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ORDERED ITEMS + RETURN CONTROLS */}
        <div className="bg-[#151515] border border-[#2d2d2d] rounded-[18px] p-[26px] mb-[24px]">
          <h2 className="text-[18px] font-bold mb-[18px] flex items-center gap-[10px]">
            <Package size={20} className="text-[#ff6258]" />
            Ordered Items
          </h2>

          <div className="flex flex-col gap-[16px]">
            {(order.items || []).map((item, idx) => {
              const prodId = getProductRefId(item);
              const activeReturn = getActiveReturnForProduct(prodId);
              const latestReturn = getLatestReturnForProduct(prodId);
              const eligibility = getReturnEligibility(item);

              return (
                <div
                  key={item._id || idx}
                  className="p-[18px] bg-[#111113] border border-[#27272c] rounded-[14px] flex flex-wrap items-center justify-between gap-[16px]"
                >
                  <div className="flex items-center gap-[16px] min-w-0 flex-1">
                    <div className="w-[78px] h-[78px] shrink-0 bg-[#1c1c20] border border-[#303036] rounded-[10px] overflow-hidden flex items-center justify-center">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-contain p-[6px]"
                        />
                      ) : (
                        <Package size={26} className="text-[#ff6258]" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-[15px] font-semibold text-white break-words">
                        {item.name}
                      </h3>
                      <p className="text-[12px] text-[#999] mt-[4px]">
                        Qty: {item.quantity} · Price: {formatPrice(item.price)}
                      </p>
                      <p className="text-[13px] font-bold text-[#ff6258] mt-[4px]">
                        Subtotal: {formatPrice(item.itemTotal || item.price * item.quantity)}
                      </p>
                      <p className="text-[11px] text-[#888] mt-[5px]">
                        {eligibility.message}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end max-[600px]:items-start gap-[8px]">
                    {activeReturn ? (
                      <>
                        <span className="py-[6px] px-[12px] rounded-[20px] text-[11px] font-semibold bg-[#29201e] border border-[#594035] text-[#ffb17c]">
                          Return: {activeReturn.status.replaceAll("_", " ")}
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate(`/returns/${activeReturn.returnId}`)}
                          className="py-[9px] px-[15px] bg-[#ff6258] text-white rounded-[8px] text-[12px] font-semibold border-0 cursor-pointer hover:bg-[#e75046]"
                        >
                          Track Return ({activeReturn.returnId})
                        </button>
                      </>
                    ) : (
                      <>
                        {latestReturn && (
                          <button
                            type="button"
                            onClick={() => navigate(`/returns/${latestReturn.returnId}`)}
                            className="text-[11px] text-[#aaa] underline bg-transparent border-0 cursor-pointer"
                          >
                            Previous return: {latestReturn.status.replaceAll("_", " ")}
                          </button>
                        )}
                        {orderStatus === "Delivered" && eligibility.eligible && (
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/returns/request/${order._id}?productId=${encodeURIComponent(
                                  prodId
                                )}`
                              )
                            }
                            className="inline-flex items-center gap-[8px] py-[10px] px-[16px] bg-[#1e1e23] border border-[#3a3a42] rounded-[9px] text-white text-[12px] font-semibold cursor-pointer hover:border-[#ff6258] hover:text-[#ff6258]"
                          >
                            <RotateCcw size={15} />
                            Return Product
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* DELIVERY ADDRESS & PRICE BREAKDOWN */}
        <div className="grid grid-cols-2 max-[750px]:grid-cols-1 gap-[24px]">
          <div className="bg-[#151515] border border-[#2d2d2d] rounded-[18px] p-[24px]">
            <h2 className="text-[16px] font-bold mb-[14px] flex items-center gap-[9px]">
              <MapPin size={18} className="text-[#ff6258]" />
              Delivery Address
            </h2>
            <p className="text-[14px] font-semibold text-white">
              {order.shippingAddress?.name}
            </p>
            <p className="text-[13px] text-[#aaa] leading-[1.7] mt-[6px]">
              {order.shippingAddress?.address}, {order.shippingAddress?.city},{" "}
              {order.shippingAddress?.state} - {order.shippingAddress?.pincode}
            </p>
            <p className="text-[13px] text-[#bbb] mt-[8px]">
              Phone: {order.shippingAddress?.phone}
            </p>
          </div>

          <div className="bg-[#151515] border border-[#2d2d2d] rounded-[18px] p-[24px]">
            <h2 className="text-[16px] font-bold mb-[14px]">Price Summary</h2>
            <div className="flex justify-between text-[13px] text-[#aaa] mb-[10px]">
              <span>Subtotal</span>
              <span className="text-white">{formatPrice(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[13px] text-[#aaa] mb-[10px]">
              <span>Shipping</span>
              <span className="text-[#70d6a0]">
                {order.shippingCharge ? formatPrice(order.shippingCharge) : "FREE"}
              </span>
            </div>
            <div className="flex justify-between text-[13px] text-[#aaa] pb-[12px] border-b border-[#2a2a2e]">
              <span>
                Discount{order.couponCode ? ` (${order.couponCode})` : ""}
              </span>
              <span className={Number(order.discount || 0) > 0 ? "text-[#4ade80]" : "text-white"}>
                {Number(order.discount || 0) > 0
                  ? `- ${formatPrice(order.discount)}`
                  : formatPrice(0)}
              </span>
            </div>
            <div className="flex justify-between items-center pt-[12px]">
              <span className="text-[14px] font-semibold">Total Paid / Payable</span>
              <strong className="text-[19px] text-[#ff6258]">
                {formatPrice(order.totalAmount)}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* CANCEL MODAL */}
      {cancelModalOpen && (
        <div
          className="fixed inset-0 z-[1000] bg-[rgba(0,0,0,0.8)] flex items-center justify-center p-[20px]"
          onClick={() => !cancelling && setCancelModalOpen(false)}
        >
          <div
            className="w-full max-w-[480px] bg-[#151515] border border-[#2f2f35] rounded-[18px] p-[26px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-[14px]">
              <h2 className="text-[20px] font-bold">Cancel Order</h2>
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                disabled={cancelling}
                className="w-[34px] h-[34px] flex items-center justify-center bg-[#202024] border border-[#333] rounded-[8px] text-[#ccc] cursor-pointer"
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleCancelOrder}>
              <p className="text-[12px] text-[#999] mb-[12px]">
                Select or enter a cancellation reason (optional):
              </p>

              <div className="flex flex-wrap gap-[8px] mb-[14px]">
                {cancelReasons.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCancelReason(preset)}
                    className={`py-[7px] px-[12px] rounded-[20px] text-[11px] border cursor-pointer ${
                      cancelReason === preset
                        ? "bg-[#ff6258] border-[#ff6258] text-white"
                        : "bg-[#1d1d21] border-[#333339] text-[#ccc]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Custom cancellation reason (optional)"
                className="w-full p-[12px] mb-[12px] bg-[#0e0e10] border border-[#333339] rounded-[10px] text-white text-[13px] outline-none focus:border-[#ff6258]"
              />

              <textarea
                rows={2}
                value={cancelComments}
                onChange={(e) => setCancelComments(e.target.value)}
                placeholder="Additional comments (optional)"
                className="w-full p-[12px] bg-[#0e0e10] border border-[#333339] rounded-[10px] text-white text-[13px] outline-none resize-none focus:border-[#ff6258]"
              />

              {cancelError && (
                <p className="mt-[10px] text-[#ff7777] text-[12px]">
                  {cancelError}
                </p>
              )}

              <div className="flex gap-[12px] mt-[18px]">
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(false)}
                  disabled={cancelling}
                  className="flex-1 min-h-[44px] bg-[#1e1e22] border border-[#333339] rounded-[10px] text-[#ddd] text-[13px] font-semibold cursor-pointer"
                >
                  Keep Order
                </button>
                <button
                  type="submit"
                  disabled={cancelling}
                  className="flex-1 min-h-[44px] bg-[#ff6258] border-0 rounded-[10px] text-white text-[13px] font-semibold cursor-pointer"
                >
                  {cancelling ? "Cancelling..." : "Confirm Cancellation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default OrderDetails;

