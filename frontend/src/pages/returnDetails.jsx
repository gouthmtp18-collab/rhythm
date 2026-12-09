import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Package,
  Truck,
  CheckCircle2,
  XCircle,
  Clock,
  CreditCard,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { parseJsonResponse } from "../context/apiHelper";
import { useModal } from "../context/modalContext";
import { useToast } from "../context/toastContext";

const API_URL = "http://localhost:5000/api";

const RETURN_STEPS = [
  { key: "RETURN_REQUESTED", label: "Return Requested" },
  { key: "APPROVED", label: "Approved" },
  { key: "PICKUP_SCHEDULED", label: "Pickup Scheduled" },
  { key: "PICKED_UP", label: "Picked Up" },
  { key: "IN_TRANSIT", label: "In Transit" },
  { key: "RECEIVED_AT_WAREHOUSE", label: "Received at Warehouse" },
  { key: "INSPECTED", label: "Inspected" },
  { key: "REFUND_INITIATED", label: "Refund Initiated" },
  { key: "REFUNDED", label: "Refunded" },
];

const CANCELLABLE_RETURN_STATES = [
  "RETURN_REQUESTED",
  "APPROVED",
  "PICKUP_SCHEDULED",
  "PICKUP_FAILED",
];

function ReturnDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showAlert, showConfirm } = useModal();
  const { showToast } = useToast();

  const [returnReq, setReturnReq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const fetchReturnDetails = useCallback(async () => {
    const token = localStorage.getItem("rhythm-token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/returns/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data.message || "Unable to load return details");
      }

      setReturnReq(data.returnRequest);
    } catch (err) {
      setError(err.message || "Failed to load return details");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchReturnDetails();
  }, [fetchReturnDetails]);

  const handleCancelReturn = async () => {
    if (!returnReq) return;
    const confirmed = await showConfirm({
      title: "Cancel Return Request",
      message: "Are you sure you want to cancel this return request?",
      confirmText: "Yes, Cancel Return",
      cancelText: "Keep Return",
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    const token = localStorage.getItem("rhythm-token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setCancelling(true);
      const response = await fetch(
        `${API_URL}/returns/${returnReq._id}/cancel`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ reason: "Cancelled by customer" }),
        }
      );

      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data.message || "Unable to cancel return request");
      }

      setReturnReq(data.returnRequest);
      showToast({
        type: "info",
        title: "Return Cancelled",
        message: `Return request ${data.returnRequest?.returnId || ""} cancelled.`,
      });
    } catch (err) {
      showAlert({
        type: "error",
        title: "Return Error",
        message: err.message || "Failed to cancel return request",
      });
    } finally {
      setCancelling(false);
    }
  };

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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080808] text-white flex flex-col items-center justify-center gap-[16px] font-['Poppins',sans-serif]">
        <RefreshCw className="text-[#ff6258] animate-spin" size={34} />
        <p className="text-[#aaa] text-[14px]">Loading return tracking...</p>
      </div>
    );
  }

  if (error || !returnReq) {
    return (
      <div className="min-h-screen bg-[#080808] text-white flex flex-col items-center justify-center gap-[16px] p-[24px] font-['Poppins',sans-serif]">
        <AlertCircle size={44} className="text-[#ff6258]" />
        <h2 className="text-[20px] font-bold">
          {error || "Return request not found"}
        </h2>
        <button
          type="button"
          onClick={() => navigate("/my-orders")}
          className="py-[11px] px-[20px] bg-[#ff6258] text-white rounded-[9px] text-[13px] font-semibold border-0 cursor-pointer"
        >
          Back to My Orders
        </button>
      </div>
    );
  }

  const currentStepIndex = RETURN_STEPS.findIndex(
    (step) => step.key === returnReq.status
  );
  const isTerminalIssue = [
    "REJECTED",
    "PICKUP_FAILED",
    "RETURN_CANCELLED",
  ].includes(returnReq.status);

  return (
    <div className="min-h-screen bg-[#080808] text-white py-[50px] px-[20px] pb-[80px] font-['Poppins',sans-serif]">
      <div className="max-w-[1000px] mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-[14px] mb-[26px]">
          <button
            type="button"
            onClick={() => navigate("/my-orders")}
            className="inline-flex items-center gap-[9px] bg-[#1b1b1b] border border-[#333] rounded-[9px] py-[11px] px-[17px] text-[#ddd] text-[13px] cursor-pointer hover:border-[#ff6258] hover:text-[#ff6258]"
          >
            <ArrowLeft size={18} />
            Back to My Orders
          </button>

          {returnReq.orderId?._id && (
            <button
              type="button"
              onClick={() => navigate(`/orders/${returnReq.orderId._id}`)}
              className="py-[10px] px-[16px] bg-[#1b1b1e] border border-[#333] rounded-[9px] text-[#ddd] text-[13px] cursor-pointer hover:border-[#ff6258]"
            >
              View Order #{returnReq.orderId.orderId}
            </button>
          )}
        </div>

        {/* RETURN HEADER */}
        <div className="bg-[#151515] border border-[#2d2d2d] rounded-[18px] p-[26px] mb-[24px]">
          <div className="flex flex-wrap items-center justify-between gap-[15px] pb-[20px] border-b border-[#2a2a2e]">
            <div>
              <p className="text-[#888] text-[11px] tracking-[1.4px]">
                RETURN REQUEST ID
              </p>
              <h1 className="text-[22px] max-[550px]:text-[18px] font-bold mt-[4px]">
                {returnReq.returnId}
              </h1>
            </div>

            <span
              className={`py-[8px] px-[16px] rounded-[30px] text-[12px] font-semibold border ${
                returnReq.status === "REFUNDED"
                  ? "text-[#70d6a0] bg-[#14271d] border-[#28543b]"
                  : isTerminalIssue
                  ? "text-[#ff7777] bg-[#301919] border-[#633333]"
                  : "bg-[#29201e] text-[#ffb17c] border-[#594035]"
              }`}
            >
              {returnReq.status.replaceAll("_", " ")}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-[18px] pt-[20px]">
            <div className="w-[78px] h-[78px] shrink-0 bg-[#1e1e22] border border-[#303036] rounded-[12px] overflow-hidden flex items-center justify-center">
              {returnReq.productId?.image ? (
                <img
                  src={returnReq.productId.image}
                  alt={returnReq.productId.name}
                  className="w-full h-full object-contain p-[6px]"
                />
              ) : (
                <Package size={26} className="text-[#ff6258]" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h2 className="text-[16px] font-bold text-white">
                {returnReq.productId?.name || "Returned Product"}
              </h2>
              <p className="text-[13px] text-[#aaa] mt-[4px]">
                Qty: {returnReq.itemQuantity} · Eligible Refund:{" "}
                <strong className="text-[#ff6258]">
                  {formatPrice(returnReq.refundEligibleAmount)}
                </strong>
              </p>
              <p className="text-[12px] text-[#bbb] mt-[6px]">
                <strong>Reason:</strong> {returnReq.reason}
                {returnReq.comments ? ` — ${returnReq.comments}` : ""}
              </p>
            </div>

            {CANCELLABLE_RETURN_STATES.includes(returnReq.status) && (
              <button
                type="button"
                onClick={handleCancelReturn}
                disabled={cancelling}
                className="py-[10px] px-[16px] bg-[#2a1718] border border-[#5c2c2f] rounded-[10px] text-[#ff7777] text-[12px] font-semibold cursor-pointer hover:bg-[#ff5145] hover:text-white"
              >
                {cancelling ? "Cancelling..." : "Cancel Return Request"}
              </button>
            )}
          </div>
        </div>

        {/* ISSUE ALERTS */}
        {returnReq.status === "REJECTED" && (
          <div className="bg-[#2c1717] border border-[#5e2c2c] rounded-[14px] p-[18px] mb-[24px] flex items-start gap-[12px]">
            <XCircle size={20} className="text-[#ff7777] shrink-0 mt-[2px]" />
            <div>
              <h3 className="text-[15px] font-bold text-[#ff7777]">
                Return Request Rejected
              </h3>
              <p className="text-[13px] text-[#e5b3b3] mt-[4px]">
                {returnReq.rejectionReason || "Rejected during review/inspection."}
              </p>
            </div>
          </div>
        )}

        {returnReq.status === "PICKUP_FAILED" && (
          <div className="bg-[#2b2016] border border-[#614222] rounded-[14px] p-[18px] mb-[24px] flex items-start gap-[12px]">
            <AlertCircle size={20} className="text-[#f2c46d] shrink-0 mt-[2px]" />
            <div>
              <h3 className="text-[15px] font-bold text-[#f2c46d]">
                Pickup Attempt Failed
              </h3>
              <p className="text-[13px] text-[#ead0a0] mt-[4px]">
                {returnReq.pickupDetails?.failureReason ||
                  "Courier pickup could not be completed. Admin will reschedule pickup."}
              </p>
            </div>
          </div>
        )}

        {/* RETURN LIFECYCLE TIMELINE */}
        <div className="bg-[#151515] border border-[#2d2d2d] rounded-[18px] p-[26px] mb-[24px]">
          <h2 className="text-[18px] font-bold mb-[18px]">
            Return Progress Timeline
          </h2>

          <div className="grid grid-cols-3 max-[760px]:grid-cols-1 gap-[12px]">
            {RETURN_STEPS.map((step, index) => {
              const historyMatch = [...(returnReq.statusHistory || [])]
                .reverse()
                .find((entry) => entry.status === step.key);

              const completed =
                currentStepIndex >= 0
                  ? index <= currentStepIndex
                  : Boolean(historyMatch);
              const isCurrent = step.key === returnReq.status;

              return (
                <div
                  key={step.key}
                  className={`p-[14px] rounded-[12px] border transition-colors ${
                    isCurrent
                      ? "bg-[#2a1919] border-[#ff6258] text-white"
                      : completed
                      ? "bg-[#15241c] border-[#28543b] text-[#70d6a0]"
                      : "bg-[#111113] border-[#26262a] text-[#666]"
                  }`}
                >
                  <div className="flex items-center gap-[8px] text-[13px] font-semibold">
                    {completed ? (
                      <CheckCircle2 size={16} />
                    ) : (
                      <Clock size={16} />
                    )}
                    <span>{step.label}</span>
                  </div>
                  <p className="text-[11px] mt-[6px] opacity-80">
                    {historyMatch ? formatDateTime(historyMatch.timestamp) : "Pending"}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* PICKUP, INSPECTION & REFUND GRID */}
        <div className="grid grid-cols-3 max-[860px]:grid-cols-1 gap-[20px] mb-[24px]">
          <div className="bg-[#151515] border border-[#2d2d2d] rounded-[16px] p-[22px]">
            <h3 className="text-[15px] font-bold mb-[12px] flex items-center gap-[8px]">
              <Truck size={17} className="text-[#ff6258]" />
              Pickup Information
            </h3>
            <p className="text-[12px] text-[#aaa] mb-[6px]">
              Courier:{" "}
              <strong className="text-white">
                {returnReq.pickupDetails?.courierPartner || "Pending assignment"}
              </strong>
            </p>
            <p className="text-[12px] text-[#aaa] mb-[6px]">
              Tracking #:{" "}
              <strong className="text-white break-all">
                {returnReq.pickupDetails?.trackingNumber || "—"}
              </strong>
            </p>
            <p className="text-[12px] text-[#aaa] mb-[6px]">
              Scheduled:{" "}
              <strong className="text-white">
                {returnReq.pickupDetails?.scheduledDate
                  ? `${new Date(
                      returnReq.pickupDetails.scheduledDate
                    ).toLocaleDateString("en-IN")} ${
                      returnReq.pickupDetails?.timeSlot || ""
                    }`
                  : "Not scheduled yet"}
              </strong>
            </p>
          </div>

          <div className="bg-[#151515] border border-[#2d2d2d] rounded-[16px] p-[22px]">
            <h3 className="text-[15px] font-bold mb-[12px] flex items-center gap-[8px]">
              <ShieldCheck size={17} className="text-[#ff6258]" />
              Warehouse Inspection
            </h3>
            <p className="text-[12px] text-[#aaa] mb-[6px]">
              Received:{" "}
              <strong className="text-white">
                {formatDateTime(returnReq.inspectionDetails?.receivedAt)}
              </strong>
            </p>
            <p className="text-[12px] text-[#aaa] mb-[6px]">
              Condition:{" "}
              <strong className="text-white">
                {returnReq.inspectionDetails?.condition || "PENDING"}
              </strong>
            </p>
            <p className="text-[12px] text-[#aaa]">
              Result:{" "}
              <strong
                className={
                  returnReq.inspectionDetails?.result === "PASSED"
                    ? "text-[#70d6a0]"
                    : returnReq.inspectionDetails?.result === "FAILED"
                    ? "text-[#ff7777]"
                    : "text-white"
                }
              >
                {returnReq.inspectionDetails?.result || "PENDING"}
              </strong>
            </p>
          </div>

          <div className="bg-[#151515] border border-[#2d2d2d] rounded-[16px] p-[22px]">
            <h3 className="text-[15px] font-bold mb-[12px] flex items-center gap-[8px]">
              <CreditCard size={17} className="text-[#ff6258]" />
              Refund Details
            </h3>
            <p className="text-[12px] text-[#aaa] mb-[6px]">
              Status:{" "}
              <strong className="text-white">
                {returnReq.refundDetails?.status || "NOT_INITIATED"}
              </strong>
            </p>
            <p className="text-[12px] text-[#aaa] mb-[6px]">
              Amount:{" "}
              <strong className="text-[#ff6258]">
                {formatPrice(
                  returnReq.refundDetails?.amount || returnReq.refundEligibleAmount
                )}
              </strong>
            </p>
            <p className="text-[12px] text-[#aaa] mb-[6px]">
              Method:{" "}
              <strong className="text-white">
                {returnReq.refundDetails?.refundMethod || "—"}
              </strong>
            </p>
            <p className="text-[12px] text-[#aaa] mb-[6px]">
              Txn ID:{" "}
              <strong className="text-white break-all">
                {returnReq.refundDetails?.refundTransactionId || "Pending"}
              </strong>
            </p>
            <p className="text-[12px] text-[#aaa]">
              Completed:{" "}
              <strong className="text-white">
                {formatDateTime(returnReq.refundDetails?.refundedAt)}
              </strong>
            </p>
          </div>
        </div>

        {/* EVIDENCE IMAGES */}
        {Array.isArray(returnReq.evidenceImages) &&
          returnReq.evidenceImages.length > 0 && (
            <div className="bg-[#151515] border border-[#2d2d2d] rounded-[18px] p-[24px] mb-[24px]">
              <h3 className="text-[16px] font-bold mb-[14px]">
                Uploaded Evidence Photos
              </h3>
              <div className="grid grid-cols-5 max-[600px]:grid-cols-2 gap-[12px]">
                {returnReq.evidenceImages.map((imgUrl, idx) => (
                  <a
                    key={imgUrl + idx}
                    href={imgUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block aspect-square rounded-[10px] overflow-hidden border border-[#303036]"
                  >
                    <img
                      src={imgUrl}
                      alt={`Evidence ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}

        {/* AUDIT LOG */}
        <div className="bg-[#151515] border border-[#2d2d2d] rounded-[18px] p-[24px]">
          <h3 className="text-[16px] font-bold mb-[14px]">Activity History</h3>
          <div className="flex flex-col gap-[12px]">
            {(returnReq.statusHistory || [])
              .slice()
              .reverse()
              .map((entry, idx) => (
                <div
                  key={idx}
                  className="p-[12px] bg-[#111113] border border-[#26262a] rounded-[10px] flex flex-wrap justify-between gap-[10px] text-[12px]"
                >
                  <div>
                    <strong className="text-[#ff6258]">
                      {entry.status.replaceAll("_", " ")}
                    </strong>
                    <p className="text-[#bbb] mt-[3px]">{entry.note}</p>
                  </div>
                  <div className="text-right text-[#888]">
                    <p>{formatDateTime(entry.timestamp)}</p>
                    <p className="uppercase text-[10px] mt-[2px]">
                      {entry.actorRole} {entry.actorName ? `· ${entry.actorName}` : ""}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReturnDetails;

