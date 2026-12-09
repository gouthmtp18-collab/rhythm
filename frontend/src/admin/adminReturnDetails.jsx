import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Truck,
  PackageCheck,
  ShieldCheck,
  CreditCard,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { parseJsonResponse } from "../context/apiHelper";
import { useToast } from "../context/toastContext";

const API_URL = "http://localhost:5000/api/returns";

const RETURN_STEPS = [
  "RETURN_REQUESTED",
  "APPROVED",
  "PICKUP_SCHEDULED",
  "PICKED_UP",
  "IN_TRANSIT",
  "RECEIVED_AT_WAREHOUSE",
  "INSPECTED",
  "REFUND_INITIATED",
  "REFUNDED",
];

function AdminReturnDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [returnReq, setReturnReq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");

  // Decision form
  const [rejectionReason, setRejectionReason] = useState("");
  const [approvalNote, setApprovalNote] = useState("");

  // Pickup form
  const [courierPartner, setCourierPartner] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("10:00 AM - 2:00 PM");
  const [pickupFailureReason, setPickupFailureReason] = useState("");

  // Inspection form
  const [inspectionCondition, setInspectionCondition] = useState("GOOD");
  const [inspectionResult, setInspectionResult] = useState("PASSED");
  const [inspectionNotes, setInspectionNotes] = useState("");
  const [restockApproved, setRestockApproved] = useState(true);

  // Refund form
  const [refundMethod, setRefundMethod] = useState("ORIGINAL_SOURCE");
  const [refundNotes, setRefundNotes] = useState("");
  const [refundTxnId, setRefundTxnId] = useState("");
  const [refundConfirmed, setRefundConfirmed] = useState(false);

  const getToken = () => localStorage.getItem("adminToken");

  const fetchReturnDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = getToken();
      if (!token) {
        throw new Error("Admin token not found. Please login again.");
      }

      const response = await fetch(`${API_URL}/admin/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data.message || "Unable to load return details");
      }

      const doc = data.returnRequest;
      setReturnReq(doc);

      if (doc?.pickupDetails?.courierPartner) {
        setCourierPartner(doc.pickupDetails.courierPartner);
      }
      if (doc?.pickupDetails?.trackingNumber) {
        setTrackingNumber(doc.pickupDetails.trackingNumber);
      }
      if (doc?.refundDetails?.refundMethod) {
        setRefundMethod(doc.refundDetails.refundMethod);
      } else if (doc?.orderId?.paymentMethod === "COD") {
        setRefundMethod("BANK_TRANSFER");
      }
    } catch (err) {
      setError(err.message || "Failed to load return request");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchReturnDetails();
  }, [fetchReturnDetails]);

  const callAdminAction = async (endpoint, body, successText) => {
    try {
      setSubmitting(true);
      setActionError("");
      setActionMessage("");

      const response = await fetch(`${API_URL}/admin/${returnReq._id}${endpoint}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(body),
      });

      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data.message || "Action failed");
      }

      setReturnReq(data.returnRequest);
      const msg = data.message || successText;
      setActionMessage(msg);
      showToast({
        type: "success",
        title: "Return Updated",
        message: msg,
      });
    } catch (err) {
      setActionError(err.message || "Action failed");
      showToast({
        type: "error",
        title: "Update Failed",
        message: err.message || "Action failed",
      });
    } finally {
      setSubmitting(false);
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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0d0d0f] text-white flex flex-col items-center justify-center gap-[15px]">
        <RefreshCw className="text-[#ff5145] animate-spin" size={30} />
        <p className="text-[#aaa]">Loading return details...</p>
      </div>
    );
  }

  if (error || !returnReq) {
    return (
      <div className="min-h-screen bg-[#0d0d0f] text-white flex flex-col items-center justify-center gap-[15px] p-[25px]">
        <AlertCircle size={40} className="text-[#ff5145]" />
        <h2 className="text-[20px] font-bold">{error || "Return not found"}</h2>
        <button
          type="button"
          onClick={() => navigate("/admin/returns")}
          className="py-[10px] px-[20px] bg-[#ff5145] border-0 rounded-[8px] text-white cursor-pointer"
        >
          Back to Returns
        </button>
      </div>
    );
  }

  const status = returnReq.status;

  return (
    <div className="min-h-screen p-[36px] max-[768px]:p-[20px] bg-[#0d0d0f] text-[#fff] font-[Arial,Helvetica,sans-serif]">
      <div className="max-w-[1150px] mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-[14px] mb-[26px]">
          <button
            type="button"
            onClick={() => navigate("/admin/returns")}
            className="inline-flex items-center gap-[8px] py-[10px] px-[16px] bg-[#1a1a1d] border border-[#303034] rounded-[9px] text-white text-[13px] cursor-pointer hover:border-[#ff5145]"
          >
            <ArrowLeft size={16} />
            Back to Return Management
          </button>

          <span className="py-[7px] px-[14px] rounded-[25px] text-[12px] font-bold bg-[#29201e] border border-[#594035] text-[#ffb17c]">
            {status.replaceAll("_", " ")}
          </span>
        </div>

        {/* ALERTS */}
        {actionMessage && (
          <div className="mb-[18px] p-[14px] rounded-[10px] bg-[#14271d] border border-[#28543b] text-[#75db9c] text-[13px]">
            {actionMessage}
          </div>
        )}
        {actionError && (
          <div className="mb-[18px] p-[14px] rounded-[10px] bg-[#3d2020] border border-[#713333] text-[#ff9999] text-[13px]">
            {actionError}
          </div>
        )}

        {/* SUMMARY HEADER */}
        <div className="bg-[#171719] border border-[#29292d] rounded-[14px] p-[24px] mb-[22px]">
          <div className="flex flex-wrap justify-between items-start gap-[16px] pb-[18px] border-b border-[#29292d]">
            <div>
              <p className="text-[#ff6258] text-[11px] tracking-[1.5px] font-bold">
                RETURN REQUEST DETAILS
              </p>
              <h1 className="text-[26px] font-bold mt-[4px]">
                {returnReq.returnId}
              </h1>
              <p className="text-[13px] text-[#999] mt-[4px]">
                Order #{returnReq.orderId?.orderId} · Created{" "}
                {formatDateTime(returnReq.createdAt)}
              </p>
            </div>

            <div className="text-right max-[600px]:text-left">
              <span className="text-[#888] text-[12px] block">
                Server-Validated Refund Cap
              </span>
              <strong className="text-[24px] text-[#ff5145]">
                ₹{Number(returnReq.refundEligibleAmount || 0).toLocaleString("en-IN")}
              </strong>
              <p className="text-[12px] text-[#aaa] mt-[3px]">
                Payment: {returnReq.orderId?.paymentMethod} (
                {returnReq.orderId?.paymentStatus})
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 max-[900px]:grid-cols-1 gap-[20px] pt-[18px] text-[13px]">
            <div>
              <h3 className="text-[#ff6258] text-[12px] font-bold mb-[8px] uppercase">
                Customer
              </h3>
              <p className="font-semibold text-white">{returnReq.userId?.name}</p>
              <p className="text-[#aaa] mt-[3px]">{returnReq.userId?.email}</p>
              <p className="text-[#aaa] mt-[3px]">{returnReq.userId?.phone}</p>
            </div>

            <div>
              <h3 className="text-[#ff6258] text-[12px] font-bold mb-[8px] uppercase">
                Product
              </h3>
              <p className="font-semibold text-white">
                {returnReq.productId?.name}
              </p>
              <p className="text-[#aaa] mt-[3px]">
                Qty: {returnReq.itemQuantity} · Unit Price: ₹
                {Number(returnReq.itemPrice || 0).toLocaleString("en-IN")}
              </p>
              <p className="text-[#aaa] mt-[3px]">
                Policy: {returnReq.productId?.returnable === false ? "Non-returnable" : `${returnReq.productId?.returnWindowDays ?? 7}-day return window`}
              </p>
            </div>

            <div>
              <h3 className="text-[#ff6258] text-[12px] font-bold mb-[8px] uppercase">
                Customer Reason &amp; Pickup Address
              </h3>
              <p className="text-white font-semibold">{returnReq.reason}</p>
              {returnReq.comments && (
                <p className="text-[#bbb] mt-[4px]">"{returnReq.comments}"</p>
              )}
              <p className="text-[#999] text-[12px] mt-[6px]">
                {returnReq.pickupDetails?.pickupAddress?.address},{" "}
                {returnReq.pickupDetails?.pickupAddress?.city} -{" "}
                {returnReq.pickupDetails?.pickupAddress?.pincode}
              </p>
            </div>
          </div>
        </div>

        {/* EVIDENCE IMAGES */}
        {Array.isArray(returnReq.evidenceImages) &&
          returnReq.evidenceImages.length > 0 && (
            <div className="bg-[#171719] border border-[#29292d] rounded-[14px] p-[24px] mb-[22px]">
              <h2 className="text-[17px] font-bold mb-[14px]">
                Customer Evidence Images
              </h2>
              <div className="grid grid-cols-5 max-[700px]:grid-cols-2 gap-[12px]">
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

        {/* LIFECYCLE STEPS */}
        <div className="bg-[#171719] border border-[#29292d] rounded-[14px] p-[24px] mb-[22px]">
          <h2 className="text-[17px] font-bold mb-[14px]">Lifecycle Progress</h2>
          <div className="flex flex-wrap gap-[8px]">
            {RETURN_STEPS.map((st, idx) => {
              const currentIdx = RETURN_STEPS.indexOf(status);
              const done = currentIdx >= 0 && idx <= currentIdx;
              return (
                <span
                  key={st}
                  className={`py-[6px] px-[11px] rounded-[20px] text-[11px] font-semibold border ${
                    st === status
                      ? "bg-[#ff5145] border-[#ff5145] text-white"
                      : done
                      ? "bg-[#193626] border-[#28543b] text-[#75db9c]"
                      : "bg-[#111114] border-[#2a2a2f] text-[#777]"
                  }`}
                >
                  {st.replaceAll("_", " ")}
                </span>
              );
            })}
          </div>
        </div>

        {/* ADMIN WORKFLOW ACTIONS */}
        <div className="grid grid-cols-2 max-[860px]:grid-cols-1 gap-[20px] mb-[22px]">
          {/* STEP 1: APPROVE OR REJECT */}
          {status === "RETURN_REQUESTED" && (
            <div className="bg-[#171719] border border-[#29292d] rounded-[14px] p-[22px]">
              <h3 className="text-[16px] font-bold mb-[14px] flex items-center gap-[8px]">
                <CheckCircle2 size={18} className="text-[#ff5145]" />
                Approve or Reject Return
              </h3>

              <input
                type="text"
                value={approvalNote}
                onChange={(e) => setApprovalNote(e.target.value)}
                placeholder="Approval note (optional)"
                className="w-full p-[11px] mb-[12px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-white text-[13px] outline-none"
              />

              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  callAdminAction(
                    "/decision",
                    { decision: "APPROVED", note: approvalNote },
                    "Return request approved"
                  )
                }
                className="w-full py-[11px] mb-[14px] bg-[#1d6b43] border-0 rounded-[8px] text-white text-[13px] font-bold cursor-pointer hover:bg-[#248252]"
              >
                Approve Return Request
              </button>

              <div className="pt-[14px] border-t border-[#29292d]">
                <input
                  type="text"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Rejection reason (required to reject)"
                  className="w-full p-[11px] mb-[10px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-white text-[13px] outline-none"
                />
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    callAdminAction(
                      "/decision",
                      { decision: "REJECTED", rejectionReason },
                      "Return request rejected"
                    )
                  }
                  className="w-full py-[11px] bg-[#7a2323] border-0 rounded-[8px] text-white text-[13px] font-bold cursor-pointer hover:bg-[#962b2b]"
                >
                  Reject Return Request
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: SCHEDULE PICKUP */}
          {(status === "APPROVED" || status === "PICKUP_FAILED") && (
            <div className="bg-[#171719] border border-[#29292d] rounded-[14px] p-[22px]">
              <h3 className="text-[16px] font-bold mb-[14px] flex items-center gap-[8px]">
                <Truck size={18} className="text-[#ff5145]" />
                {status === "PICKUP_FAILED" ? "Reschedule Pickup" : "Schedule Courier Pickup"}
              </h3>

              <div className="flex flex-col gap-[10px]">
                <input
                  type="text"
                  value={courierPartner}
                  onChange={(e) => setCourierPartner(e.target.value)}
                  placeholder="Courier Partner (e.g., BlueDart, Delhivery)"
                  className="w-full p-[11px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-white text-[13px] outline-none"
                />
                <input
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="AWB / Tracking Number (optional)"
                  className="w-full p-[11px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-white text-[13px] outline-none"
                />
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full p-[11px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-white text-[13px] outline-none"
                />
                <input
                  type="text"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  placeholder="Pickup Time Slot"
                  className="w-full p-[11px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-white text-[13px] outline-none"
                />
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    callAdminAction(
                      "/pickup",
                      {
                        status: "PICKUP_SCHEDULED",
                        courierPartner,
                        trackingNumber,
                        scheduledDate,
                        timeSlot,
                      },
                      "Pickup scheduled"
                    )
                  }
                  className="w-full py-[11px] bg-[#ff5145] border-0 rounded-[8px] text-white text-[13px] font-bold cursor-pointer hover:bg-[#e73e33]"
                >
                  Schedule Pickup
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: SHIPPING TRANSIT UPDATES */}
          {["PICKUP_SCHEDULED", "PICKED_UP", "IN_TRANSIT"].includes(status) && (
            <div className="bg-[#171719] border border-[#29292d] rounded-[14px] p-[22px]">
              <h3 className="text-[16px] font-bold mb-[14px] flex items-center gap-[8px]">
                <Truck size={18} className="text-[#ff5145]" />
                Update Pickup &amp; Shipping Status
              </h3>

              {status === "PICKUP_SCHEDULED" && (
                <div className="flex flex-col gap-[12px]">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() =>
                      callAdminAction(
                        "/pickup",
                        { status: "PICKED_UP", trackingNumber },
                        "Marked as picked up"
                      )
                    }
                    className="w-full py-[11px] bg-[#ff5145] border-0 rounded-[8px] text-white text-[13px] font-bold cursor-pointer"
                  >
                    Mark as PICKED UP
                  </button>

                  <div className="pt-[12px] border-t border-[#29292d]">
                    <input
                      type="text"
                      value={pickupFailureReason}
                      onChange={(e) => setPickupFailureReason(e.target.value)}
                      placeholder="Pickup failure reason"
                      className="w-full p-[11px] mb-[10px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-white text-[13px] outline-none"
                    />
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() =>
                        callAdminAction(
                          "/pickup",
                          {
                            status: "PICKUP_FAILED",
                            failureReason: pickupFailureReason,
                          },
                          "Pickup marked failed"
                        )
                      }
                      className="w-full py-[11px] bg-[#7a2323] border-0 rounded-[8px] text-white text-[13px] font-bold cursor-pointer"
                    >
                      Mark PICKUP FAILED
                    </button>
                  </div>
                </div>
              )}

              {status === "PICKED_UP" && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    callAdminAction(
                      "/pickup",
                      { status: "IN_TRANSIT" },
                      "Marked as In Transit"
                    )
                  }
                  className="w-full py-[11px] bg-[#ff5145] border-0 rounded-[8px] text-white text-[13px] font-bold cursor-pointer"
                >
                  Mark as IN TRANSIT to Warehouse
                </button>
              )}

              {status === "IN_TRANSIT" && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    callAdminAction(
                      "/warehouse-receive",
                      { note: "Physically received at Rhythm warehouse" },
                      "Warehouse receipt confirmed"
                    )
                  }
                  className="w-full py-[11px] bg-[#1d6b43] border-0 rounded-[8px] text-white text-[13px] font-bold cursor-pointer flex items-center justify-center gap-[8px]"
                >
                  <PackageCheck size={17} />
                  Confirm RECEIVED AT WAREHOUSE
                </button>
              )}
            </div>
          )}

          {/* STEP 4: WAREHOUSE INSPECTION */}
          {status === "RECEIVED_AT_WAREHOUSE" && (
            <div className="bg-[#171719] border border-[#29292d] rounded-[14px] p-[22px]">
              <h3 className="text-[16px] font-bold mb-[14px] flex items-center gap-[8px]">
                <ShieldCheck size={18} className="text-[#ff5145]" />
                Record Warehouse Inspection
              </h3>

              <div className="flex flex-col gap-[10px]">
                <select
                  value={inspectionCondition}
                  onChange={(e) => setInspectionCondition(e.target.value)}
                  className="w-full p-[11px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-white text-[13px] outline-none"
                >
                  <option value="GOOD">Condition: GOOD</option>
                  <option value="DAMAGED">Condition: DAMAGED</option>
                  <option value="MISSING_ITEMS">Condition: MISSING ITEMS</option>
                  <option value="WRONG_ITEM">Condition: WRONG ITEM</option>
                  <option value="USED">Condition: USED</option>
                </select>

                <select
                  value={inspectionResult}
                  onChange={(e) => setInspectionResult(e.target.value)}
                  className="w-full p-[11px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-white text-[13px] outline-none"
                >
                  <option value="PASSED">Result: PASSED (Eligible for Refund)</option>
                  <option value="FAILED">Result: FAILED (Ineligible for Refund)</option>
                </select>

                <textarea
                  rows={2}
                  value={inspectionNotes}
                  onChange={(e) => setInspectionNotes(e.target.value)}
                  placeholder="Inspection notes..."
                  className="w-full p-[11px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-white text-[13px] outline-none resize-none"
                />

                {inspectionResult === "PASSED" && (
                  <label className="flex items-center gap-[9px] text-[12px] text-[#ccc] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={restockApproved}
                      onChange={(e) => setRestockApproved(e.target.checked)}
                      className="accent-[#ff5145]"
                    />
                    <span>Restock product quantity back into store inventory</span>
                  </label>
                )}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    callAdminAction(
                      "/inspect",
                      {
                        condition: inspectionCondition,
                        result: inspectionResult,
                        notes: inspectionNotes,
                        restockApproved,
                      },
                      "Inspection recorded"
                    )
                  }
                  className="w-full py-[11px] bg-[#ff5145] border-0 rounded-[8px] text-white text-[13px] font-bold cursor-pointer"
                >
                  Save Inspection Result
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: POST-INSPECTION REFUND INITIATION OR REJECTION */}
          {status === "INSPECTED" && (
            <div className="bg-[#171719] border border-[#29292d] rounded-[14px] p-[22px]">
              <h3 className="text-[16px] font-bold mb-[14px] flex items-center gap-[8px]">
                <CreditCard size={18} className="text-[#ff5145]" />
                Post-Inspection Action
              </h3>

              {returnReq.inspectionDetails?.result === "PASSED" ? (
                <div className="flex flex-col gap-[10px]">
                  <p className="text-[12px] text-[#75db9c]">
                    Inspection PASSED ({returnReq.inspectionDetails.condition}).
                    Initiate refund of ₹
                    {Number(returnReq.refundEligibleAmount || 0).toLocaleString(
                      "en-IN"
                    )}
                    .
                  </p>

                  <select
                    value={refundMethod}
                    onChange={(e) => setRefundMethod(e.target.value)}
                    className="w-full p-[11px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-white text-[13px] outline-none"
                  >
                    <option value="ORIGINAL_SOURCE">Original Payment Source</option>
                    <option value="BANK_TRANSFER">Bank Transfer (COD / Manual)</option>
                    <option value="UPI">UPI Refund</option>
                    <option value="STORE_CREDIT">Store Credit</option>
                  </select>

                  <input
                    type="text"
                    value={refundNotes}
                    onChange={(e) => setRefundNotes(e.target.value)}
                    placeholder="Refund notes (optional)"
                    className="w-full p-[11px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-white text-[13px] outline-none"
                  />

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() =>
                      callAdminAction(
                        "/refund/initiate",
                        { refundMethod, notes: refundNotes },
                        "Refund initiated"
                      )
                    }
                    className="w-full py-[11px] bg-[#1d6b43] border-0 rounded-[8px] text-white text-[13px] font-bold cursor-pointer"
                  >
                    Initiate Refund
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-[10px]">
                  <p className="text-[12px] text-[#ff9999]">
                    Inspection FAILED ({returnReq.inspectionDetails?.condition}).
                    Reject return with policy reason:
                  </p>
                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Post-inspection rejection reason"
                    className="w-full p-[11px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-white text-[13px] outline-none"
                  />
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() =>
                      callAdminAction(
                        "/decision",
                        { decision: "REJECTED", rejectionReason },
                        "Return rejected after inspection"
                      )
                    }
                    className="w-full py-[11px] bg-[#7a2323] border-0 rounded-[8px] text-white text-[13px] font-bold cursor-pointer"
                  >
                    Reject After Inspection
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 6: VERIFIED MANUAL REFUND COMPLETION */}
          {status === "REFUND_INITIATED" && (
            <div className="bg-[#171719] border border-[#29292d] rounded-[14px] p-[22px]">
              <h3 className="text-[16px] font-bold mb-[14px] flex items-center gap-[8px]">
                <CreditCard size={18} className="text-[#ff5145]" />
                Verify &amp; Complete Refund
              </h3>

              <p className="text-[12px] text-[#bbb] mb-[12px]">
                Amount: ₹
                {Number(
                  returnReq.refundDetails?.amount ||
                    returnReq.refundEligibleAmount ||
                    0
                ).toLocaleString("en-IN")}{" "}
                · Method: {returnReq.refundDetails?.refundMethod || "MANUAL"}
                {returnReq.refundDetails?.beneficiaryDetails
                  ? ` · Customer info: ${returnReq.refundDetails.beneficiaryDetails}`
                  : ""}
              </p>

              <div className="flex flex-col gap-[10px]">
                <input
                  type="text"
                  value={refundTxnId}
                  onChange={(e) => setRefundTxnId(e.target.value)}
                  placeholder="Verified Refund Transaction / UTR ID"
                  className="w-full p-[11px] bg-[#0d0d0f] border border-[#343438] rounded-[8px] text-white text-[13px] outline-none"
                />

                <label className="flex items-center gap-[9px] text-[12px] text-[#ccc] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={refundConfirmed}
                    onChange={(e) => setRefundConfirmed(e.target.checked)}
                    className="accent-[#ff5145]"
                  />
                  <span>
                    I confirm the refund transfer is completed and verified
                  </span>
                </label>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    callAdminAction(
                      "/refund/complete",
                      {
                        refundTransactionId: refundTxnId,
                        refundMethod,
                        notes: refundNotes,
                        confirmed: refundConfirmed,
                      },
                      "Refund completed"
                    )
                  }
                  className="w-full py-[11px] bg-[#1d6b43] border-0 rounded-[8px] text-white text-[13px] font-bold cursor-pointer"
                >
                  Confirm &amp; Mark REFUNDED
                </button>
              </div>
            </div>
          )}

          {/* COMPLETED / REJECTED / CANCELLED READONLY SUMMARY */}
          {["REFUNDED", "REJECTED", "RETURN_CANCELLED"].includes(status) && (
            <div className="bg-[#171719] border border-[#29292d] rounded-[14px] p-[22px]">
              <h3 className="text-[16px] font-bold mb-[10px] flex items-center gap-[8px]">
                {status === "REFUNDED" ? (
                  <CheckCircle2 size={18} className="text-[#75db9c]" />
                ) : (
                  <XCircle size={18} className="text-[#ff7777]" />
                )}
                Final Return Resolution: {status.replaceAll("_", " ")}
              </h3>
              {status === "REFUNDED" && (
                <div className="text-[13px] text-[#ccc] space-y-[6px]">
                  <p>
                    Transaction ID:{" "}
                    <strong className="text-white">
                      {returnReq.refundDetails?.refundTransactionId}
                    </strong>
                  </p>
                  <p>
                    Refunded On:{" "}
                    <strong className="text-white">
                      {formatDateTime(returnReq.refundDetails?.refundedAt)}
                    </strong>
                  </p>
                </div>
              )}
              {status === "REJECTED" && (
                <p className="text-[13px] text-[#ff9b9b]">
                  Rejection Reason: {returnReq.rejectionReason}
                </p>
              )}
            </div>
          )}
        </div>

        {/* FULL AUDIT HISTORY */}
        <div className="bg-[#171719] border border-[#29292d] rounded-[14px] p-[24px]">
          <h2 className="text-[17px] font-bold mb-[14px]">
            Audit Trail &amp; Status History
          </h2>
          <div className="flex flex-col gap-[10px]">
            {(returnReq.statusHistory || [])
              .slice()
              .reverse()
              .map((entry, idx) => (
                <div
                  key={idx}
                  className="p-[12px] bg-[#111114] border border-[#29292d] rounded-[10px] flex flex-wrap justify-between gap-[10px] text-[12px]"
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

export default AdminReturnDetails;

