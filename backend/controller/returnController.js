const crypto = require("crypto");
const mongoose = require("mongoose");

const Order = require("../models/Order");
const Product = require("../models/Product");
const ReturnRequest = require("../models/ReturnRequest");
const User = require("../models/User");
const cloudinary = require("../config/claudinary");
const { processGatewayRefund } = require("../config/refundHelper");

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
  const userDoc = await User.findById(reqUser.id).select("name role").catch(() => null);
  return {
    actorId: reqUser.id,
    actorRole: reqUser.role === "admin" ? "admin" : fallbackRole,
    actorName: userDoc?.name || reqUser.email || "",
  };
};

const uploadBufferToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "rhythm/returns",
        resource_type: "image",
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });

const findReturnRequest = async (identifier) => {
  if (mongoose.Types.ObjectId.isValid(identifier)) {
    const byId = await ReturnRequest.findById(identifier);
    if (byId) return byId;
  }
  return ReturnRequest.findOne({ returnId: identifier });
};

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

// CUSTOMER: CREATE RETURN REQUEST

const createReturnRequest = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const { orderId, productId, reason, comments, refundMethod, beneficiaryDetails } =
      req.body;

    if (!orderId || !productId || !reason) {
      return res.status(400).json({
        success: false,
        message: "Order ID, product ID, and return reason are required",
      });
    }

    if (!RETURN_REASONS.includes(reason)) {
      return res.status(400).json({
        success: false,
        message: "Invalid return reason selected",
      });
    }

    let order = null;
    if (mongoose.Types.ObjectId.isValid(orderId)) {
      order = await Order.findOne({ _id: orderId, user: userId });
    } else {
      order = await Order.findOne({ orderId, user: userId });
    }

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.orderStatus !== "Delivered") {
      return res.status(400).json({
        success: false,
        message: "Only delivered orders are eligible for return",
      });
    }

    const orderItem = (order.items || []).find(
      (item) => String(item.product) === String(productId)
    );

    if (!orderItem) {
      return res.status(400).json({
        success: false,
        message: "Selected product does not belong to this order",
      });
    }

    const product = await Product.findById(orderItem.product);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (product.returnable === false) {
      return res.status(400).json({
        success: false,
        message: `${product.name} is not eligible for return under its return policy`,
      });
    }

    const windowDays =
      Number.isFinite(product.returnWindowDays) && product.returnWindowDays >= 0
        ? product.returnWindowDays
        : 7;

    const deliveryDate = order.deliveredAt || order.updatedAt || order.createdAt;
    const elapsedMs = Date.now() - new Date(deliveryDate).getTime();
    const maxWindowMs = windowDays * 24 * 60 * 60 * 1000;

    if (elapsedMs > maxWindowMs) {
      return res.status(400).json({
        success: false,
        message: `Return window of ${windowDays} days from delivery has expired`,
      });
    }

    const existingActiveReturn = await ReturnRequest.findOne({
      orderId: order._id,
      productId: product._id,
      status: { $in: ACTIVE_RETURN_STATUSES },
    });

    if (existingActiveReturn) {
      return res.status(409).json({
        success: false,
        message: `An active return (${existingActiveReturn.returnId}) already exists for this product`,
      });
    }

    // Upload evidence images if provided
    const uploadedImages = [];
    if (Array.isArray(req.files) && req.files.length > 0) {
      for (const file of req.files.slice(0, 5)) {
        const url = await uploadBufferToCloudinary(file.buffer);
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

    const actor = await getActorInfo(req.user, "user");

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

    const populated = await ReturnRequest.findById(newReturn._id)
      .populate("orderId", "orderId totalAmount paymentMethod paymentStatus orderStatus deliveredAt shippingAddress")
      .populate("productId", "name brand image price returnable returnWindowDays");

    return res.status(201).json({
      success: true,
      message: "Return request submitted successfully",
      returnRequest: populated,
    });
  } catch (error) {
    console.error("Create return request error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit return request",
    });
  }
};

// CUSTOMER: VIEW OWN RETURN REQUESTS

const getMyReturns = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const returns = await ReturnRequest.find({ userId })
      .populate("orderId", "orderId totalAmount paymentMethod paymentStatus orderStatus deliveredAt")
      .populate("productId", "name brand image price")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: returns.length,
      returns,
    });
  } catch (error) {
    console.error("Get my returns error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch return requests",
    });
  }
};

// CUSTOMER / ADMIN: VIEW SINGLE RETURN DETAILS & TRACKING

const getReturnById = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const isAdmin = req.user?.role?.toLowerCase() === "admin";

    const doc = await findReturnRequest(req.params.id);
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: "Return request not found",
      });
    }

    if (!isAdmin && String(doc.userId) !== String(userId)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this return request",
      });
    }

    const populated = await ReturnRequest.findById(doc._id)
      .populate(
        "orderId",
        "orderId totalAmount subtotal shippingCharge paymentMethod paymentStatus orderStatus deliveredAt shippingAddress createdAt"
      )
      .populate("productId", "name brand category image price returnable returnWindowDays")
      .populate("userId", "name email phone");

    return res.status(200).json({
      success: true,
      returnRequest: populated,
    });
  } catch (error) {
    console.error("Get return details error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load return details",
    });
  }
};

// CUSTOMER: CANCEL RETURN REQUEST (BEFORE PICKUP)

const cancelMyReturn = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const returnReq = await findReturnRequest(req.params.id);

    if (!returnReq) {
      return res.status(404).json({
        success: false,
        message: "Return request not found",
      });
    }

    if (String(returnReq.userId) !== String(userId)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to cancel this return request",
      });
    }

    if (!canTransition(returnReq.status, "RETURN_CANCELLED")) {
      return res.status(400).json({
        success: false,
        message: `Return request cannot be cancelled when status is ${returnReq.status}`,
      });
    }

    const actor = await getActorInfo(req.user, "user");
    const reason =
      typeof req.body?.reason === "string" && req.body.reason.trim()
        ? req.body.reason.trim()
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

    const populated = await ReturnRequest.findById(returnReq._id)
      .populate("orderId", "orderId totalAmount paymentMethod paymentStatus orderStatus deliveredAt shippingAddress")
      .populate("productId", "name brand image price")
      .populate("userId", "name email phone");

    return res.status(200).json({
      success: true,
      message: "Return request cancelled",
      returnRequest: populated,
    });
  } catch (error) {
    console.error("Cancel return error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to cancel return request",
    });
  }
};

// ADMIN: VIEW ALL RETURN REQUESTS + STATS + SEARCH + FILTER

const getAllReturnsAdmin = async (req, res) => {
  try {
    const { status, search, startDate, endDate } = req.query;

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
      .populate("orderId", "orderId totalAmount paymentMethod paymentStatus orderStatus shippingAddress createdAt")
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

    return res.status(200).json({
      success: true,
      count: returns.length,
      stats,
      returns,
    });
  } catch (error) {
    console.error("Admin get returns error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load return requests",
    });
  }
};

// ADMIN: APPROVE OR REJECT RETURN REQUEST

const decideReturnRequest = async (req, res) => {
  try {
    const { decision, rejectionReason, note } = req.body;
    const returnReq = await findReturnRequest(req.params.id);

    if (!returnReq) {
      return res.status(404).json({
        success: false,
        message: "Return request not found",
      });
    }

    if (!["APPROVED", "REJECTED"].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: "Decision must be APPROVED or REJECTED",
      });
    }

    if (!canTransition(returnReq.status, decision)) {
      return res.status(400).json({
        success: false,
        message: `Cannot transition return from ${returnReq.status} to ${decision}`,
      });
    }

    if (
      decision === "REJECTED" &&
      (typeof rejectionReason !== "string" || !rejectionReason.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a rejection reason",
      });
    }

    const actor = await getActorInfo(req.user, "admin");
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

    const populated = await ReturnRequest.findById(returnReq._id)
      .populate("orderId", "orderId totalAmount paymentMethod paymentStatus orderStatus deliveredAt shippingAddress")
      .populate("productId", "name brand category image price")
      .populate("userId", "name email phone");

    return res.status(200).json({
      success: true,
      message: `Return request ${decision.toLowerCase()}`,
      returnRequest: populated,
    });
  } catch (error) {
    console.error("Decide return request error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update return decision",
    });
  }
};

// ADMIN: SCHEDULE PICKUP & UPDATE SHIPPING STATUS

const updatePickupAndShipping = async (req, res) => {
  try {
    const {
      status,
      courierPartner,
      trackingNumber,
      scheduledDate,
      timeSlot,
      failureReason,
      notes,
    } = req.body;

    const returnReq = await findReturnRequest(req.params.id);
    if (!returnReq) {
      return res.status(404).json({
        success: false,
        message: "Return request not found",
      });
    }

    const allowedPickupStatuses = [
      "PICKUP_SCHEDULED",
      "PICKED_UP",
      "IN_TRANSIT",
      "PICKUP_FAILED",
    ];

    if (!allowedPickupStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid pickup/shipping status",
      });
    }

    if (!canTransition(returnReq.status, status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot transition return from ${returnReq.status} to ${status}`,
      });
    }

    if (status === "PICKUP_SCHEDULED") {
      if (!courierPartner || !String(courierPartner).trim() || !scheduledDate) {
        return res.status(400).json({
          success: false,
          message: "Courier partner and scheduled date are required to schedule pickup",
        });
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
        return res.status(400).json({
          success: false,
          message: "Please specify why the pickup failed",
        });
      }
      returnReq.pickupDetails.failureReason = String(failureReason).trim();
    }

    if (typeof notes === "string" && notes.trim()) {
      returnReq.pickupDetails.notes = notes.trim();
    }

    const actor = await getActorInfo(req.user, "admin");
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

    const populated = await ReturnRequest.findById(returnReq._id)
      .populate("orderId", "orderId totalAmount paymentMethod paymentStatus orderStatus deliveredAt shippingAddress")
      .populate("productId", "name brand category image price")
      .populate("userId", "name email phone");

    return res.status(200).json({
      success: true,
      message: "Pickup and shipping status updated",
      returnRequest: populated,
    });
  } catch (error) {
    console.error("Update pickup status error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update pickup status",
    });
  }
};

// ADMIN: CONFIRM WAREHOUSE RECEIPT

const confirmWarehouseReceipt = async (req, res) => {
  try {
    const returnReq = await findReturnRequest(req.params.id);
    if (!returnReq) {
      return res.status(404).json({
        success: false,
        message: "Return request not found",
      });
    }

    if (!canTransition(returnReq.status, "RECEIVED_AT_WAREHOUSE")) {
      return res.status(400).json({
        success: false,
        message: `Cannot mark as received at warehouse from ${returnReq.status}`,
      });
    }

    const now = new Date();
    const actor = await getActorInfo(req.user, "admin");

    returnReq.status = "RECEIVED_AT_WAREHOUSE";
    returnReq.inspectionDetails.receivedAt = now;
    returnReq.inspectionDetails.receivedBy = req.user.id;
    returnReq.statusHistory.push({
      status: "RECEIVED_AT_WAREHOUSE",
      note: req.body?.note
        ? String(req.body.note).trim()
        : "Returned item physically received at warehouse",
      ...actor,
      timestamp: now,
    });

    await returnReq.save();

    const populated = await ReturnRequest.findById(returnReq._id)
      .populate("orderId", "orderId totalAmount paymentMethod paymentStatus orderStatus deliveredAt shippingAddress")
      .populate("productId", "name brand category image price")
      .populate("userId", "name email phone");

    return res.status(200).json({
      success: true,
      message: "Warehouse receipt confirmed",
      returnRequest: populated,
    });
  } catch (error) {
    console.error("Warehouse receipt error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to confirm warehouse receipt",
    });
  }
};

// ADMIN: RECORD PRODUCT INSPECTION RESULT

const inspectReturnedProduct = async (req, res) => {
  try {
    const { condition, result, notes, restockApproved } = req.body;
    const returnReq = await findReturnRequest(req.params.id);

    if (!returnReq) {
      return res.status(404).json({
        success: false,
        message: "Return request not found",
      });
    }

    if (!canTransition(returnReq.status, "INSPECTED")) {
      return res.status(400).json({
        success: false,
        message: `Product must be received at warehouse before inspection (current status: ${returnReq.status})`,
      });
    }

    const allowedConditions = [
      "GOOD",
      "DAMAGED",
      "MISSING_ITEMS",
      "WRONG_ITEM",
      "USED",
    ];
    if (!allowedConditions.includes(condition)) {
      return res.status(400).json({
        success: false,
        message: "Valid inspection condition is required",
      });
    }

    if (!["PASSED", "FAILED"].includes(result)) {
      return res.status(400).json({
        success: false,
        message: "Inspection result must be PASSED or FAILED",
      });
    }

    const now = new Date();
    const actor = await getActorInfo(req.user, "admin");
    const shouldRestock = Boolean(restockApproved) && result === "PASSED";

    returnReq.status = "INSPECTED";
    returnReq.inspectionDetails.condition = condition;
    returnReq.inspectionDetails.result = result;
    returnReq.inspectionDetails.notes =
      typeof notes === "string" ? notes.trim() : "";
    returnReq.inspectionDetails.inspectedBy = req.user.id;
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

    const populated = await ReturnRequest.findById(returnReq._id)
      .populate("orderId", "orderId totalAmount paymentMethod paymentStatus orderStatus deliveredAt shippingAddress")
      .populate("productId", "name brand category image price")
      .populate("userId", "name email phone");

    return res.status(200).json({
      success: true,
      message: "Inspection recorded successfully",
      returnRequest: populated,
    });
  } catch (error) {
    console.error("Inspect return error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to record inspection",
    });
  }
};

// ADMIN: INITIATE REFUND (WITH IDEMPOTENCY + GATEWAY/MANUAL WORKFLOW)

const initiateReturnRefund = async (req, res) => {
  try {
    const returnReq = await findReturnRequest(req.params.id);
    if (!returnReq) {
      return res.status(404).json({
        success: false,
        message: "Return request not found",
      });
    }

    if (
      returnReq.status === "REFUND_INITIATED" ||
      returnReq.status === "REFUNDED" ||
      returnReq.refundDetails?.status === "INITIATED" ||
      returnReq.refundDetails?.status === "COMPLETED"
    ) {
      return res.status(409).json({
        success: false,
        message: "Duplicate refund blocked: refund has already been initiated or completed",
      });
    }

    if (!canTransition(returnReq.status, "REFUND_INITIATED")) {
      return res.status(400).json({
        success: false,
        message: `Return must pass inspection before initiating refund (current status: ${returnReq.status})`,
      });
    }

    if (returnReq.inspectionDetails?.result !== "PASSED") {
      return res.status(400).json({
        success: false,
        message: "Cannot initiate refund for a return that failed inspection",
      });
    }

    const order = await Order.findById(returnReq.orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Associated order not found",
      });
    }

    const idempotencyKey = `RET-REFUND-${returnReq._id}`;
    const duplicateKeyMatch = await ReturnRequest.findOne({
      _id: { $ne: returnReq._id },
      "refundDetails.idempotencyKey": idempotencyKey,
    });

    if (duplicateKeyMatch) {
      return res.status(409).json({
        success: false,
        message: "Duplicate refund request detected via idempotency check",
      });
    }

    // Never trust customer/client refund amount — always use server-validated refundEligibleAmount
    const refundAmount = Number(returnReq.refundEligibleAmount || 0);
    if (refundAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Refund amount must be greater than zero",
      });
    }

    const actor = await getActorInfo(req.user, "admin");
    const now = new Date();
    const chosenMethod =
      req.body?.refundMethod ||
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
    returnReq.refundDetails.notes = req.body?.notes
      ? String(req.body.notes).trim()
      : returnReq.refundDetails.notes || "";
    returnReq.refundDetails.initiatedBy = req.user.id;
    returnReq.refundDetails.initiatedAt = now;

    if (gatewayResult.completed) {
      returnReq.status = "REFUNDED";
      returnReq.refundDetails.status = "COMPLETED";
      returnReq.refundDetails.refundTransactionId = gatewayResult.transactionId;
      returnReq.refundDetails.refundedBy = req.user.id;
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
        note: `Refund of ₹${refundAmount.toLocaleString("en-IN")} initiated (${returnReq.refundDetails.refundMethod}); awaiting verified confirmation`,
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

    const populated = await ReturnRequest.findById(returnReq._id)
      .populate("orderId", "orderId totalAmount paymentMethod paymentStatus orderStatus deliveredAt shippingAddress")
      .populate("productId", "name brand category image price")
      .populate("userId", "name email phone");

    return res.status(200).json({
      success: true,
      message: gatewayResult.completed
        ? "Refund processed and confirmed by payment gateway"
        : "Refund initiated. Verify transfer and enter transaction ID to complete.",
      returnRequest: populated,
    });
  } catch (error) {
    console.error("Initiate return refund error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to initiate refund",
    });
  }
};

// ADMIN: COMPLETE / CONFIRM REFUND WITH VERIFIED TRANSACTION ID

const completeReturnRefund = async (req, res) => {
  try {
    const { refundTransactionId, refundMethod, notes, confirmed } = req.body;

    const returnReq = await findReturnRequest(req.params.id);
    if (!returnReq) {
      return res.status(404).json({
        success: false,
        message: "Return request not found",
      });
    }

    if (
      returnReq.status === "REFUNDED" ||
      returnReq.refundDetails?.status === "COMPLETED"
    ) {
      return res.status(409).json({
        success: false,
        message: "Duplicate refund blocked: refund is already completed",
      });
    }

    if (!canTransition(returnReq.status, "REFUNDED")) {
      return res.status(400).json({
        success: false,
        message: `Refund must be initiated before marking completed (current status: ${returnReq.status})`,
      });
    }

    if (!confirmed) {
      return res.status(400).json({
        success: false,
        message: "Manual refund confirmation checkbox must be verified",
      });
    }

    if (
      typeof refundTransactionId !== "string" ||
      !refundTransactionId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Verified refund transaction ID is required",
      });
    }

    const cleanTxnId = refundTransactionId.trim();
    const now = new Date();
    const actor = await getActorInfo(req.user, "admin");

    returnReq.status = "REFUNDED";
    returnReq.refundDetails.status = "COMPLETED";
    returnReq.refundDetails.refundTransactionId = cleanTxnId;
    if (refundMethod) {
      returnReq.refundDetails.refundMethod = refundMethod;
    }
    if (typeof notes === "string" && notes.trim()) {
      returnReq.refundDetails.notes = notes.trim();
    }
    returnReq.refundDetails.refundedBy = req.user.id;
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

    const populated = await ReturnRequest.findById(returnReq._id)
      .populate("orderId", "orderId totalAmount paymentMethod paymentStatus orderStatus deliveredAt shippingAddress")
      .populate("productId", "name brand category image price")
      .populate("userId", "name email phone");

    return res.status(200).json({
      success: true,
      message: "Refund marked as completed",
      returnRequest: populated,
    });
  } catch (error) {
    console.error("Complete return refund error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to complete refund",
    });
  }
};

module.exports = {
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

