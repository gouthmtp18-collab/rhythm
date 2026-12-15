import crypto from "crypto";
import mongoose from "mongoose";

import Order from "../models/Order.js";
import Product from "../models/Product.js";
import ReturnRequest from "../models/ReturnRequest.js";
import User from "../models/User.js";
import { uploadImageBuffer } from "./uploadService.js";
import { processGatewayRefund } from "../config/refundHelper.js";
import { ServiceError } from "./serviceError.js";

const { RETURN_REASONS, RETURN_STATUSES } = ReturnRequest;

const ALLOWED_RETURN_TRANSITIONS = {
  RETURN_REQUESTED: ["APPROVED", "REJECTED", "RETURN_CANCELLED"],
  APPROVED: ["PICKUP_SCHEDULED", "REJECTED", "RETURN_CANCELLED"],
  PICKUP_SCHEDULED: ["PICKED_UP", "PICKUP_FAILED", "RETURN_CANCELLED"],
  PICKUP_FAILED: ["PICKUP_SCHEDULED", "REJECTED", "RETURN_CANCELLED"],
  PICKED_UP: ["IN_TRANSIT"],
  IN_TRANSIT: ["RECEIVED_AT_WAREHOUSE"],
  RECEIVED_AT_WAREHOUSE: ["INSPECTED"],
  INSPECTED: ["REFUND_INITIATED", "REJECTED"],
  REFUND_INITIATED: ["REFUNDED"],
  REFUNDED: [],
  REJECTED: [],
  RETURN_CANCELLED: [],
};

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

const canTransition = (fromStatus, toStatus) => {
  const allowed = ALLOWED_RETURN_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
};

const getActorInfo = async (reqUser, fallbackRole = "user") => {
  if (!reqUser?.id) {
    return { actorId: null, actorRole: fallbackRole, actorName: "" };
  }
  const userDoc = await User.findById(reqUser.id)
    .select("name role")
    .catch(() => null);
  return {
    actorId: reqUser.id,
    actorRole: reqUser.role === "admin" ? "admin" : fallbackRole,
    actorName: userDoc?.name || reqUser.email || "",
  };
};

const findReturnRequest = async (identifier) => {
  if (mongoose.Types.ObjectId.isValid(identifier)) {
    const byId = await ReturnRequest.findById(identifier);
    if (byId) return byId;
  }
  return ReturnRequest.findOne({ returnId: identifier });
};

const populateReturnDetails = (returnRequestId) =>
  ReturnRequest.findById(returnRequestId)
    .populate(
      "orderId",
      "orderId totalAmount paymentMethod paymentStatus orderStatus deliveredAt shippingAddress"
    )
    .populate("productId", "name brand category image price")
    .populate("userId", "name email phone");

const syncOrderReturnSummary = async (orderId) => {
  const returns = await ReturnRequest.find({ orderId }).sort({ createdAt: -1 });
  if (returns.length === 0) return;

  const latest = returns[0];
  let legacyStatus = "Requested";
  if (
    returns.some((r) =>
      [
        "APPROVED",
        "PICKUP_SCHEDULED",
        "PICKED_UP",
        "IN_TRANSIT",
        "RECEIVED_AT_WAREHOUSE",
        "INSPECTED",
        "REFUND_INITIATED",
        "REFUNDED",
      ].includes(r.status)
    )
  ) {
    legacyStatus = "Approved";
  } else if (returns.every((r) => r.status === "REJECTED")) {
    legacyStatus = "Rejected";
  } else if (returns.every((r) => r.status === "RETURN_CANCELLED")) {
    legacyStatus = "Not Requested";
  }

  await Order.updateOne(
    { _id: orderId },
    {
      returnRequested: legacyStatus !== "Not Requested",
      returnReason: latest.reason || "",
      returnStatus: legacyStatus,
    }
  ).catch(() => {});
};

/**
 * Validates eligibility, uploads optional evidence images, and creates a customer return request.
 */
const createReturnRequest = async (
  reqUser,
  { orderId, productId, reason, comments, refundMethod, beneficiaryDetails },
  files = []
) => {
  const userId = reqUser?.id || reqUser?._id;
  if (!userId) {
    throw new ServiceError(401, "Authentication required");
  }

  if (!orderId || !productId || !reason) {
    throw new ServiceError(
      400,
      "Order ID, product ID, and return reason are required"
    );
  }

  if (!RETURN_REASONS.includes(reason)) {
    throw new ServiceError(400, "Invalid return reason selected");
  }

  const order = mongoose.Types.ObjectId.isValid(orderId)
    ? await Order.findOne({ _id: orderId, user: userId })
    : await Order.findOne({ orderId, user: userId });

  if (!order) {
    throw new ServiceError(404, "Order not found");
  }

  if (order.orderStatus !== "Delivered") {
    throw new ServiceError(400, "Only delivered orders are eligible for return");
  }

  const orderItem = (order.items || []).find(
    (item) => String(item.product) === String(productId)
  );
  if (!orderItem) {
    throw new ServiceError(
      400,
      "Selected product does not belong to this order"
    );
  }

  const product = await Product.findById(orderItem.product);
  if (!product) {
    throw new ServiceError(404, "Product not found");
  }

  if (product.returnable === false) {
    throw new ServiceError(
      400,
      `${product.name} is not eligible for return under its return policy`
    );
  }

  const windowDays =
    Number.isFinite(product.returnWindowDays) && product.returnWindowDays >= 0
      ? product.returnWindowDays
      : 7;

  const deliveryDate = order.deliveredAt || order.updatedAt || order.createdAt;
  const elapsedMs = Date.now() - new Date(deliveryDate).getTime();
  const maxWindowMs = windowDays * 24 * 60 * 60 * 1000;

  if (elapsedMs > maxWindowMs) {
    throw new ServiceError(
      400,
      `Return window of ${windowDays} days from delivery has expired`
    );
  }

  const existingActiveReturn = await ReturnRequest.findOne({
    orderId: order._id,
    productId: product._id,
    status: { $in: ACTIVE_RETURN_STATUSES },
  });

  if (existingActiveReturn) {
    throw new ServiceError(
      409,
      `An active return (${existingActiveReturn.returnId}) already exists for this product`
    );
  }

  const uploadedImages = [];
  if (Array.isArray(files) && files.length > 0) {
    for (const file of files.slice(0, 5)) {
      const url = await uploadImageBuffer(file.buffer, "rhythm/returns", {
        mimetype: file.mimetype,
        originalname: file.originalname,
      });
      uploadedImages.push(url);
    }
  }

  // Server-side calculation of eligible refund amount (never trust client amount)
  const computedAmount = Math.min(
    Number(orderItem.itemTotal || orderItem.price * orderItem.quantity || 0),
    Number(order.totalAmount || 0)
  );

  const allowedRefundMethods =
    order.paymentMethod === "COD"
      ? ["BANK_TRANSFER", "UPI", "STORE_CREDIT"]
      : ["ORIGINAL_SOURCE", "STORE_CREDIT"];

  const selectedRefundMethod = allowedRefundMethods.includes(refundMethod)
    ? refundMethod
    : allowedRefundMethods[0];

  const returnId =
    "RET-" +
    Date.now() +
    "-" +
    crypto.randomBytes(3).toString("hex").toUpperCase();

  const actor = await getActorInfo(reqUser, "user");

  const newReturn = await ReturnRequest.create({
    returnId,
    orderId: order._id,
    userId,
    productId: product._id,
    itemQuantity: orderItem.quantity || 1,
    itemPrice: orderItem.price || product.price,
    refundEligibleAmount: computedAmount,
    reason,
    comments: typeof comments === "string" ? comments.trim() : "",
    evidenceImages: uploadedImages,
    status: "RETURN_REQUESTED",
    pickupDetails: {
      pickupAddress: {
        name: order.shippingAddress?.name || "",
        phone: order.shippingAddress?.phone || "",
        address: order.shippingAddress?.address || "",
        city: order.shippingAddress?.city || "",
        state: order.shippingAddress?.state || "",
        pincode: order.shippingAddress?.pincode || "",
      },
    },
    refundDetails: {
      amount: computedAmount,
      paymentMethod: order.paymentMethod,
      refundMethod: selectedRefundMethod,
      beneficiaryDetails:
        typeof beneficiaryDetails === "string"
          ? beneficiaryDetails.trim()
          : "",
      status: "NOT_INITIATED",
    },
    statusHistory: [
      {
        status: "RETURN_REQUESTED",
        note: `Return requested by customer: ${reason}`,
        ...actor,
        timestamp: new Date(),
      },
    ],
  });

  await syncOrderReturnSummary(order._id);

  return ReturnRequest.findById(newReturn._id)
    .populate(
      "orderId",
      "orderId totalAmount paymentMethod paymentStatus orderStatus deliveredAt shippingAddress"
    )
    .populate("productId", "name brand image price returnable returnWindowDays");
};

/**
 * Lists all return requests belonging to the authenticated customer.
 */
const getMyReturns = async (userId) => {
  return ReturnRequest.find({ userId })
    .populate(
      "orderId",
      "orderId totalAmount paymentMethod paymentStatus orderStatus deliveredAt"
    )
    .populate("productId", "name brand image price")
    .sort({ createdAt: -1 });
};

/**
 * Fetches full return details with owner-or-admin authorization.
 */
const getReturnById = async (identifier, { userId, isAdmin }) => {
  const doc = await findReturnRequest(identifier);
  if (!doc) {
    throw new ServiceError(404, "Return request not found");
  }

  if (!isAdmin && String(doc.userId) !== String(userId)) {
    throw new ServiceError(403, "You are not authorized to view this return request");
  }

  return ReturnRequest.findById(doc._id)
    .populate(
      "orderId",
      "orderId totalAmount subtotal shippingCharge paymentMethod paymentStatus orderStatus deliveredAt shippingAddress createdAt"
    )
    .populate(
      "productId",
      "name brand category image price returnable returnWindowDays"
    )
    .populate("userId", "name email phone");
};

/**
 * Allows the customer owner to cancel a return request before pickup.
 */
const cancelMyReturn = async (identifier, reqUser, reasonInput) => {
  const userId = reqUser?.id || reqUser?._id;
  const returnReq = await findReturnRequest(identifier);

  if (!returnReq) {
    throw new ServiceError(404, "Return request not found");
  }

  if (String(returnReq.userId) !== String(userId)) {
    throw new ServiceError(
      403,
      "You are not authorized to cancel this return request"
    );
  }

  if (!canTransition(returnReq.status, "RETURN_CANCELLED")) {
    throw new ServiceError(
      400,
      `Return request cannot be cancelled when status is ${returnReq.status}`
    );
  }

  const actor = await getActorInfo(reqUser, "user");
  const reason =
    typeof reasonInput === "string" && reasonInput.trim()
      ? reasonInput.trim()
      : "Cancelled by customer";

  returnReq.status = "RETURN_CANCELLED";
  returnReq.statusHistory.push({
    status: "RETURN_CANCELLED",
    note: reason,
    ...actor,
    timestamp: new Date(),
  });

  await returnReq.save();
  await syncOrderReturnSummary(returnReq.orderId);

  return ReturnRequest.findById(returnReq._id)
    .populate(
      "orderId",
      "orderId totalAmount paymentMethod paymentStatus orderStatus deliveredAt shippingAddress"
    )
    .populate("productId", "name brand image price")
    .populate("userId", "name email phone");
};

/**
 * Lists all return requests with dashboard aggregate stats and search/date/status filters (Admin).
 */
const getAllReturnsAdmin = async ({ status, search, startDate, endDate } = {}) => {
  const query = {};
  if (status && status !== "ALL" && RETURN_STATUSES.includes(status)) {
    query.status = status;
  }

  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) {
      query.createdAt.$gte = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.createdAt.$lte = end;
    }
  }

  const allForStats = await ReturnRequest.find().select("status");

  const stats = {
    total: allForStats.length,
    pending: allForStats.filter((r) => r.status === "RETURN_REQUESTED").length,
    approved: allForStats.filter((r) => r.status === "APPROVED").length,
    inTransit: allForStats.filter((r) =>
      ["PICKUP_SCHEDULED", "PICKED_UP", "IN_TRANSIT"].includes(r.status)
    ).length,
    received: allForStats.filter((r) =>
      ["RECEIVED_AT_WAREHOUSE", "INSPECTED"].includes(r.status)
    ).length,
    refundsPending: allForStats.filter((r) => r.status === "REFUND_INITIATED")
      .length,
    refunded: allForStats.filter((r) => r.status === "REFUNDED").length,
  };

  let returns = await ReturnRequest.find(query)
    .populate(
      "orderId",
      "orderId totalAmount paymentMethod paymentStatus orderStatus shippingAddress createdAt"
    )
    .populate("productId", "name brand category image price")
    .populate("userId", "name email phone")
    .sort({ createdAt: -1 });

  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase();
    returns = returns.filter((item) => {
      const retId = (item.returnId || "").toLowerCase();
      const ordId = (item.orderId?.orderId || "").toLowerCase();
      const customerName = (item.userId?.name || "").toLowerCase();
      const customerEmail = (item.userId?.email || "").toLowerCase();
      const productName = (item.productId?.name || "").toLowerCase();
      return (
        retId.includes(q) ||
        ordId.includes(q) ||
        customerName.includes(q) ||
        customerEmail.includes(q) ||
        productName.includes(q)
      );
    });
  }

  return { stats, returns };
};

/**
 * Approves or rejects a return request with state transition and audit logging (Admin).
 */
const decideReturnRequest = async (
  identifier,
  reqUser,
  { decision, rejectionReason, note } = {}
) => {
  const returnReq = await findReturnRequest(identifier);
  if (!returnReq) {
    throw new ServiceError(404, "Return request not found");
  }

  if (!["APPROVED", "REJECTED"].includes(decision)) {
    throw new ServiceError(400, "Decision must be APPROVED or REJECTED");
  }

  if (!canTransition(returnReq.status, decision)) {
    throw new ServiceError(
      400,
      `Cannot transition return from ${returnReq.status} to ${decision}`
    );
  }

  if (
    decision === "REJECTED" &&
    (typeof rejectionReason !== "string" || !rejectionReason.trim())
  ) {
    throw new ServiceError(400, "Please provide a rejection reason");
  }

  const actor = await getActorInfo(reqUser, "admin");
  returnReq.status = decision;
  if (decision === "REJECTED") {
    returnReq.rejectionReason = rejectionReason.trim();
  }

  returnReq.statusHistory.push({
    status: decision,
    note:
      decision === "REJECTED"
        ? `Rejected: ${rejectionReason.trim()}`
        : typeof note === "string" && note.trim()
        ? note.trim()
        : "Return request approved by admin",
    ...actor,
    timestamp: new Date(),
  });

  await returnReq.save();
  await syncOrderReturnSummary(returnReq.orderId);

  return populateReturnDetails(returnReq._id);
};

/**
 * Updates pickup scheduling and courier transit milestones (Admin).
 */
const updatePickupAndShipping = async (
  identifier,
  reqUser,
  {
    status,
    courierPartner,
    trackingNumber,
    scheduledDate,
    timeSlot,
    failureReason,
    notes,
  } = {}
) => {
  const returnReq = await findReturnRequest(identifier);
  if (!returnReq) {
    throw new ServiceError(404, "Return request not found");
  }

  const allowedPickupStatuses = [
    "PICKUP_SCHEDULED",
    "PICKED_UP",
    "IN_TRANSIT",
    "PICKUP_FAILED",
  ];

  if (!allowedPickupStatuses.includes(status)) {
    throw new ServiceError(400, "Invalid pickup/shipping status");
  }

  if (!canTransition(returnReq.status, status)) {
    throw new ServiceError(
      400,
      `Cannot transition return from ${returnReq.status} to ${status}`
    );
  }

  if (status === "PICKUP_SCHEDULED") {
    if (!courierPartner || !String(courierPartner).trim() || !scheduledDate) {
      throw new ServiceError(
        400,
        "Courier partner and scheduled date are required to schedule pickup"
      );
    }
    returnReq.pickupDetails.courierPartner = String(courierPartner).trim();
    returnReq.pickupDetails.trackingNumber = trackingNumber
      ? String(trackingNumber).trim()
      : returnReq.pickupDetails.trackingNumber || "";
    returnReq.pickupDetails.scheduledDate = new Date(scheduledDate);
    returnReq.pickupDetails.timeSlot = timeSlot ? String(timeSlot).trim() : "";
    returnReq.pickupDetails.failureReason = "";
  }

  const now = new Date();
  if (status === "PICKED_UP") {
    returnReq.pickupDetails.pickedUpAt = now;
    if (trackingNumber && String(trackingNumber).trim()) {
      returnReq.pickupDetails.trackingNumber = String(trackingNumber).trim();
    }
  }

  if (status === "IN_TRANSIT") {
    returnReq.pickupDetails.inTransitAt = now;
  }

  if (status === "PICKUP_FAILED") {
    if (!failureReason || !String(failureReason).trim()) {
      throw new ServiceError(400, "Please specify why the pickup failed");
    }
    returnReq.pickupDetails.failureReason = String(failureReason).trim();
  }

  if (typeof notes === "string" && notes.trim()) {
    returnReq.pickupDetails.notes = notes.trim();
  }

  const actor = await getActorInfo(reqUser, "admin");
  returnReq.status = status;
  returnReq.statusHistory.push({
    status,
    note:
      status === "PICKUP_SCHEDULED"
        ? `Pickup scheduled with ${returnReq.pickupDetails.courierPartner}`
        : status === "PICKUP_FAILED"
        ? `Pickup failed: ${returnReq.pickupDetails.failureReason}`
        : notes && String(notes).trim()
        ? String(notes).trim()
        : `Status updated to ${status}`,
    ...actor,
    timestamp: now,
  });

  await returnReq.save();
  return populateReturnDetails(returnReq._id);
};

/**
 * Confirms physical receipt of returned item at the warehouse (Admin).
 */
const confirmWarehouseReceipt = async (identifier, reqUser, noteInput) => {
  const returnReq = await findReturnRequest(identifier);
  if (!returnReq) {
    throw new ServiceError(404, "Return request not found");
  }

  if (!canTransition(returnReq.status, "RECEIVED_AT_WAREHOUSE")) {
    throw new ServiceError(
      400,
      `Cannot mark as received at warehouse from ${returnReq.status}`
    );
  }

  const now = new Date();
  const actor = await getActorInfo(reqUser, "admin");

  returnReq.status = "RECEIVED_AT_WAREHOUSE";
  returnReq.inspectionDetails.receivedAt = now;
  returnReq.inspectionDetails.receivedBy = reqUser.id;
  returnReq.statusHistory.push({
    status: "RECEIVED_AT_WAREHOUSE",
    note: noteInput
      ? String(noteInput).trim()
      : "Returned item physically received at warehouse",
    ...actor,
    timestamp: now,
  });

  await returnReq.save();
  return populateReturnDetails(returnReq._id);
};

/**
 * Records quality inspection findings and optionally restocks passed units (Admin).
 */
const inspectReturnedProduct = async (
  identifier,
  reqUser,
  { condition, result, notes, restockApproved } = {}
) => {
  const returnReq = await findReturnRequest(identifier);
  if (!returnReq) {
    throw new ServiceError(404, "Return request not found");
  }

  if (!canTransition(returnReq.status, "INSPECTED")) {
    throw new ServiceError(
      400,
      `Product must be received at warehouse before inspection (current status: ${returnReq.status})`
    );
  }

  const allowedConditions = [
    "GOOD",
    "DAMAGED",
    "MISSING_ITEMS",
    "WRONG_ITEM",
    "USED",
  ];
  if (!allowedConditions.includes(condition)) {
    throw new ServiceError(400, "Valid inspection condition is required");
  }

  if (!["PASSED", "FAILED"].includes(result)) {
    throw new ServiceError(400, "Inspection result must be PASSED or FAILED");
  }

  const now = new Date();
  const actor = await getActorInfo(reqUser, "admin");
  const shouldRestock = Boolean(restockApproved) && result === "PASSED";

  returnReq.status = "INSPECTED";
  returnReq.inspectionDetails.condition = condition;
  returnReq.inspectionDetails.result = result;
  returnReq.inspectionDetails.notes =
    typeof notes === "string" ? notes.trim() : "";
  returnReq.inspectionDetails.inspectedBy = reqUser.id;
  returnReq.inspectionDetails.inspectedAt = now;
  returnReq.inspectionDetails.restockApproved = shouldRestock;

  if (shouldRestock && !returnReq.inspectionDetails.inventoryRestocked) {
    await Product.updateOne(
      { _id: returnReq.productId },
      { $inc: { stock: returnReq.itemQuantity || 1 } }
    );
    returnReq.inspectionDetails.inventoryRestocked = true;
  }

  returnReq.statusHistory.push({
    status: "INSPECTED",
    note: `Inspection ${result} (${condition})${
      returnReq.inspectionDetails.notes
        ? ` — ${returnReq.inspectionDetails.notes}`
        : ""
    }`,
    ...actor,
    timestamp: now,
  });

  await returnReq.save();
  return populateReturnDetails(returnReq._id);
};

/**
 * Initiates refund for an inspected return with idempotency and gateway/manual workflow (Admin).
 */
const initiateReturnRefund = async (
  identifier,
  reqUser,
  { refundMethod, notes } = {}
) => {
  const returnReq = await findReturnRequest(identifier);
  if (!returnReq) {
    throw new ServiceError(404, "Return request not found");
  }

  if (
    returnReq.status === "REFUND_INITIATED" ||
    returnReq.status === "REFUNDED" ||
    returnReq.refundDetails?.status === "INITIATED" ||
    returnReq.refundDetails?.status === "COMPLETED"
  ) {
    throw new ServiceError(
      409,
      "Duplicate refund blocked: refund has already been initiated or completed"
    );
  }

  if (!canTransition(returnReq.status, "REFUND_INITIATED")) {
    throw new ServiceError(
      400,
      `Return must pass inspection before initiating refund (current status: ${returnReq.status})`
    );
  }

  if (returnReq.inspectionDetails?.result !== "PASSED") {
    throw new ServiceError(
      400,
      "Cannot initiate refund for a return that failed inspection"
    );
  }

  const order = await Order.findById(returnReq.orderId);
  if (!order) {
    throw new ServiceError(404, "Associated order not found");
  }

  const idempotencyKey = `RET-REFUND-${returnReq._id}`;
  const duplicateKeyMatch = await ReturnRequest.findOne({
    _id: { $ne: returnReq._id },
    "refundDetails.idempotencyKey": idempotencyKey,
  });

  if (duplicateKeyMatch) {
    throw new ServiceError(
      409,
      "Duplicate refund request detected via idempotency check"
    );
  }

  // Never trust client refund amount — always use server-validated refundEligibleAmount
  const refundAmount = Number(returnReq.refundEligibleAmount || 0);
  if (refundAmount <= 0) {
    throw new ServiceError(400, "Refund amount must be greater than zero");
  }

  const actor = await getActorInfo(reqUser, "admin");
  const now = new Date();
  const chosenMethod =
    refundMethod ||
    returnReq.refundDetails?.refundMethod ||
    (order.paymentMethod === "COD" ? "BANK_TRANSFER" : "ORIGINAL_SOURCE");

  const gatewayResult = await processGatewayRefund({
    order,
    amount: refundAmount,
    idempotencyKey,
    notes: {
      returnId: returnReq.returnId,
      orderId: order.orderId,
    },
  });

  returnReq.refundDetails.amount = refundAmount;
  returnReq.refundDetails.paymentMethod = order.paymentMethod;
  returnReq.refundDetails.refundMethod =
    chosenMethod || gatewayResult.refundMethod;
  returnReq.refundDetails.idempotencyKey = idempotencyKey;
  returnReq.refundDetails.gateway = gatewayResult.gateway;
  returnReq.refundDetails.notes = notes
    ? String(notes).trim()
    : returnReq.refundDetails.notes || "";
  returnReq.refundDetails.initiatedBy = reqUser.id;
  returnReq.refundDetails.initiatedAt = now;

  if (gatewayResult.completed) {
    returnReq.status = "REFUNDED";
    returnReq.refundDetails.status = "COMPLETED";
    returnReq.refundDetails.refundTransactionId = gatewayResult.transactionId;
    returnReq.refundDetails.refundedBy = reqUser.id;
    returnReq.refundDetails.refundedAt = now;

    returnReq.statusHistory.push(
      {
        status: "REFUND_INITIATED",
        note: "Refund initiated via payment gateway",
        ...actor,
        timestamp: now,
      },
      {
        status: "REFUNDED",
        note: `Gateway refund confirmed (${gatewayResult.transactionId})`,
        ...actor,
        timestamp: now,
      }
    );

    order.paymentStatus = "Refunded";
    await order.save();
  } else {
    returnReq.status = "REFUND_INITIATED";
    returnReq.refundDetails.status = "INITIATED";
    returnReq.refundDetails.refundTransactionId =
      gatewayResult.transactionId || "";

    returnReq.statusHistory.push({
      status: "REFUND_INITIATED",
      note: `Refund of ₹${refundAmount.toLocaleString(
        "en-IN"
      )} initiated (${returnReq.refundDetails.refundMethod}); awaiting verified confirmation`,
      ...actor,
      timestamp: now,
    });

    if (order.paymentStatus !== "Refunded") {
      order.paymentStatus = "Refund Initiated";
      await order.save();
    }
  }

  await returnReq.save();
  await syncOrderReturnSummary(returnReq.orderId);

  const populated = await populateReturnDetails(returnReq._id);
  return {
    returnRequest: populated,
    message: gatewayResult.completed
      ? "Refund processed and confirmed by payment gateway"
      : "Refund initiated. Verify transfer and enter transaction ID to complete.",
  };
};

/**
 * Confirms manual return refund completion with verified transaction ID (Admin).
 */
const completeReturnRefund = async (
  identifier,
  reqUser,
  { refundTransactionId, refundMethod, notes, confirmed } = {}
) => {
  const returnReq = await findReturnRequest(identifier);
  if (!returnReq) {
    throw new ServiceError(404, "Return request not found");
  }

  if (
    returnReq.status === "REFUNDED" ||
    returnReq.refundDetails?.status === "COMPLETED"
  ) {
    throw new ServiceError(
      409,
      "Duplicate refund blocked: refund is already completed"
    );
  }

  if (!canTransition(returnReq.status, "REFUNDED")) {
    throw new ServiceError(
      400,
      `Refund must be initiated before marking completed (current status: ${returnReq.status})`
    );
  }

  if (!confirmed) {
    throw new ServiceError(
      400,
      "Manual refund confirmation checkbox must be verified"
    );
  }

  if (typeof refundTransactionId !== "string" || !refundTransactionId.trim()) {
    throw new ServiceError(400, "Verified refund transaction ID is required");
  }

  const cleanTxnId = refundTransactionId.trim();
  const now = new Date();
  const actor = await getActorInfo(reqUser, "admin");

  returnReq.status = "REFUNDED";
  returnReq.refundDetails.status = "COMPLETED";
  returnReq.refundDetails.refundTransactionId = cleanTxnId;
  if (refundMethod) {
    returnReq.refundDetails.refundMethod = refundMethod;
  }
  if (typeof notes === "string" && notes.trim()) {
    returnReq.refundDetails.notes = notes.trim();
  }
  returnReq.refundDetails.refundedBy = reqUser.id;
  returnReq.refundDetails.refundedAt = now;

  returnReq.statusHistory.push({
    status: "REFUNDED",
    note: `Manual refund verified and completed (Txn: ${cleanTxnId})`,
    ...actor,
    timestamp: now,
  });

  await returnReq.save();

  await Order.updateOne(
    { _id: returnReq.orderId },
    { paymentStatus: "Refunded" }
  ).catch(() => {});

  await syncOrderReturnSummary(returnReq.orderId);

  return populateReturnDetails(returnReq._id);
};

export {
  createReturnRequest,
  getMyReturns,
  getReturnById,
  cancelMyReturn,
  getAllReturnsAdmin,
  decideReturnRequest,
  updatePickupAndShipping,
  confirmWarehouseReceipt,
  inspectReturnedProduct,
  initiateReturnRefund,
  completeReturnRefund,
};
export default {
  createReturnRequest,
  getMyReturns,
  getReturnById,
  cancelMyReturn,
  getAllReturnsAdmin,
  decideReturnRequest,
  updatePickupAndShipping,
  confirmWarehouseReceipt,
  inspectReturnedProduct,
  initiateReturnRefund,
  completeReturnRefund,
};
