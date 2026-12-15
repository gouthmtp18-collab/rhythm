import crypto from "crypto";
import mongoose from "mongoose";
import Razorpay from "razorpay";

import Order from "../models/Order.js";
import Product from "../models/Product.js";
import ReturnRequest from "../models/ReturnRequest.js";
import { processGatewayRefund } from "../config/refundHelper.js";
import {
  validateAndComputeCoupon,
  recordCouponUsage,
} from "../config/couponHelper.js";
import logger from "../config/logger.js";
import { ServiceError } from "./serviceError.js";

const MAX_CART_PRODUCTS = 5;
const CANCELLABLE_ORDER_STATUSES = ["Pending", "Confirmed"];

const escapeRegex = (value) =>
  String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const resolveProduct = async (productRef) => {
  if (mongoose.Types.ObjectId.isValid(productRef)) {
    const byId = await Product.findById(productRef);
    if (byId) return byId;
  }

  const numericId = Number(productRef);
  if (Number.isInteger(numericId) && numericId > 0) {
    return Product.findOne({ id: numericId });
  }

  return null;
};

const prepareOrderData = async ({
  items,
  shippingAddress,
  paymentMethod,
  couponCode,
  userId,
}) => {
  if (!userId) {
    throw new ServiceError(401, "Please login to place an order");
  }

  if (!items || !Array.isArray(items) || items.length === 0) {
    throw new ServiceError(400, "Your cart is empty");
  }

  if (!shippingAddress || typeof shippingAddress !== "object") {
    throw new ServiceError(400, "Please provide a delivery address");
  }

  const requiredAddressFields = [
    "name",
    "phone",
    "address",
    "city",
    "state",
    "pincode",
  ];

  const sanitizedAddress = {};
  for (const field of requiredAddressFields) {
    const value = shippingAddress[field];
    if (typeof value !== "string" || !value.trim()) {
      throw new ServiceError(
        400,
        `Please provide ${field} in your delivery address`
      );
    }
    sanitizedAddress[field] = value.trim();
  }

  if (!["COD", "Razorpay"].includes(paymentMethod)) {
    throw new ServiceError(400, "Invalid payment method");
  }

  const requestedMap = new Map();
  let totalRequestedQuantity = 0;

  for (const item of items) {
    const productRef = item.productId || item.product;
    const quantity = Number(item.quantity);

    if (!productRef || !Number.isInteger(quantity) || quantity < 1) {
      throw new ServiceError(400, "Invalid product or quantity");
    }

    totalRequestedQuantity += quantity;
    if (totalRequestedQuantity > MAX_CART_PRODUCTS) {
      throw new ServiceError(
        400,
        `Maximum ${MAX_CART_PRODUCTS} products allowed in cart per order.`
      );
    }

    const product = await resolveProduct(productRef);
    if (!product) {
      throw new ServiceError(404, "One of the products was not found");
    }

    const key = product._id.toString();
    const existing = requestedMap.get(key);
    if (existing) {
      existing.quantity += quantity;
    } else {
      requestedMap.set(key, { product, quantity });
    }
  }

  const orderItems = [];
  let subtotal = 0;

  for (const { product, quantity } of requestedMap.values()) {
    const price = Number(product.price);
    if (!Number.isFinite(price) || price < 0) {
      throw new ServiceError(400, "Invalid product price");
    }

    if (Number(product.stock || 0) < quantity) {
      throw new ServiceError(
        400,
        `${product.name} is out of stock or has insufficient quantity`
      );
    }

    const itemTotal = price * quantity;
    subtotal += itemTotal;

    orderItems.push({
      product: product._id,
      name: product.name,
      image: product.image || "",
      price,
      quantity,
      itemTotal,
    });
  }

  let discount = 0;
  let appliedCoupon = null;
  if (typeof couponCode === "string" && couponCode.trim()) {
    const couponResult = await validateAndComputeCoupon({
      code: couponCode,
      subtotal,
      userId,
    });
    appliedCoupon = couponResult.coupon;
    discount = couponResult.discountAmount;
  }

  const shippingCharge = subtotal >= 5000 ? 0 : 99;
  const tax = 0;
  const totalAmount = Math.max(0, subtotal - discount) + shippingCharge + tax;

  return {
    sanitizedAddress,
    requestedMap,
    orderItems,
    subtotal,
    shippingCharge,
    tax,
    discount,
    coupon: appliedCoupon,
    couponCode: appliedCoupon ? appliedCoupon.code : "",
    totalAmount,
  };
};

const restoreStock = async (decrementedItems) => {
  for (const dec of decrementedItems) {
    await Product.updateOne(
      { _id: dec.productId },
      { $inc: { stock: dec.quantity } }
    ).catch(() => {});
  }
};

const deductStockAtomically = async (requestedMap) => {
  const decrementedItems = [];
  try {
    for (const { product, quantity } of requestedMap.values()) {
      const updated = await Product.findOneAndUpdate(
        { _id: product._id, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { returnDocument: "after" }
      );
      if (!updated) {
        throw new ServiceError(
          400,
          `${product.name} is out of stock or has insufficient quantity`
        );
      }
      decrementedItems.push({ productId: product._id, quantity });
    }
    return decrementedItems;
  } catch (err) {
    await restoreStock(decrementedItems);
    throw err;
  }
};

const restoreOrderInventory = async (items) => {
  for (const item of items || []) {
    if (item.product && item.quantity) {
      await Product.updateOne(
        { _id: item.product },
        { $inc: { stock: item.quantity } }
      ).catch(() => {});
    }
  }
};

/**
 * Places a COD order after validating items, coupon, and atomically deducting stock.
 */
const createCodOrder = async ({
  userId,
  items,
  shippingAddress,
  paymentMethod,
  couponCode,
}) => {
  if (paymentMethod === "Razorpay") {
    throw new ServiceError(
      400,
      "Use Razorpay checkout verification to complete online payment"
    );
  }

  let decrementedItems = [];
  try {
    const prepared = await prepareOrderData({
      items,
      shippingAddress,
      paymentMethod: paymentMethod || "COD",
      couponCode,
      userId,
    });

    decrementedItems = await deductStockAtomically(prepared.requestedMap);

    const orderId =
      "RHYTHM-" +
      Date.now() +
      "-" +
      crypto.randomBytes(3).toString("hex").toUpperCase();

    const newOrder = await Order.create({
      user: userId,
      orderId,
      items: prepared.orderItems,
      shippingAddress: prepared.sanitizedAddress,
      subtotal: prepared.subtotal,
      shippingCharge: prepared.shippingCharge,
      tax: prepared.tax,
      discount: prepared.discount,
      couponCode: prepared.couponCode,
      totalAmount: prepared.totalAmount,
      paymentMethod: "COD",
      orderStatus: "Confirmed",
      paymentStatus: "Pending",
    });

    if (prepared.coupon) {
      await recordCouponUsage(prepared.coupon._id, userId).catch(() => {});
    }

    return newOrder;
  } catch (error) {
    await restoreStock(decrementedItems);
    throw error;
  }
};

/**
 * Returns public Razorpay configuration status and key ID.
 */
const getRazorpayConfig = () => {
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
  return {
    configured: Boolean(keyId && keySecret),
    keyId,
  };
};

/**
 * Validates order payload and creates a Razorpay payment order via Razorpay SDK.
 */
const createRazorpayPaymentOrder = async ({
  userId,
  items,
  shippingAddress,
  couponCode,
}) => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new ServiceError(
      503,
      "Razorpay gateway keys (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured on the server. Please configure them in backend/.env or use Cash on Delivery."
    );
  }

  const prepared = await prepareOrderData({
    items,
    shippingAddress,
    paymentMethod: "Razorpay",
    couponCode,
    userId,
  });

  const amountInPaise = Math.round(Number(prepared.totalAmount) * 100);
  if (amountInPaise < 100) {
    throw new ServiceError(
      400,
      "Order total must be at least ₹1 for online payment"
    );
  }

  const razorpay = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });

  const receipt = `rcpt_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`;
  let razorpayOrder;
  try {
    razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt,
      notes: {
        userId: String(userId),
        couponCode: prepared.couponCode || "",
      },
    });
  } catch (gatewayError) {
    const gatewayStatus = Number(gatewayError?.statusCode || 502);
    const gatewayDesc =
      gatewayError?.error?.description ||
      gatewayError?.message ||
      "Unable to initiate Razorpay payment";

    logger.error(
      { gatewayStatus, gatewayDesc },
      "Razorpay gateway order error"
    );

    // Never forward upstream 401/403 from Razorpay as backend 401/403 (would log user out)
    const safeStatus =
      gatewayStatus === 401 || gatewayStatus === 403
        ? 502
        : gatewayStatus >= 400 && gatewayStatus < 600
        ? gatewayStatus
        : 502;

    throw new ServiceError(
      safeStatus,
      gatewayStatus === 401
        ? "Razorpay gateway authentication failed. Please verify RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET in backend/.env or use Cash on Delivery."
        : gatewayDesc
    );
  }

  return {
    keyId,
    razorpayOrder,
    summary: {
      subtotal: prepared.subtotal,
      discount: prepared.discount,
      couponCode: prepared.couponCode,
      shippingCharge: prepared.shippingCharge,
      totalAmount: prepared.totalAmount,
    },
  };
};

/**
 * Verifies Razorpay HMAC signature with idempotency protection and persists the paid order.
 */
const verifyAndCreateRazorpayOrder = async ({
  userId,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
  items,
  shippingAddress,
  couponCode,
}) => {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    throw new ServiceError(
      503,
      "Razorpay gateway secret is not configured on the server."
    );
  }

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ServiceError(
      400,
      "Missing Razorpay payment verification parameters"
    );
  }

  // Idempotency guard for repeated callback requests
  const existingOrder = await Order.findOne({
    razorpayPaymentId: razorpay_payment_id,
  });
  if (existingOrder) {
    return { alreadyVerified: true, order: existingOrder };
  }

  const expectedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  const receivedBuf = Buffer.from(String(razorpay_signature), "utf8");
  const isSignatureValid =
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf);

  if (!isSignatureValid) {
    throw new ServiceError(400, "Payment verification failed: invalid signature");
  }

  let decrementedItems = [];
  try {
    const prepared = await prepareOrderData({
      items,
      shippingAddress,
      paymentMethod: "Razorpay",
      couponCode,
      userId,
    });

    decrementedItems = await deductStockAtomically(prepared.requestedMap);

    const orderId =
      "RHYTHM-" +
      Date.now() +
      "-" +
      crypto.randomBytes(3).toString("hex").toUpperCase();

    const newOrder = await Order.create({
      user: userId,
      orderId,
      items: prepared.orderItems,
      shippingAddress: prepared.sanitizedAddress,
      subtotal: prepared.subtotal,
      shippingCharge: prepared.shippingCharge,
      tax: prepared.tax,
      discount: prepared.discount,
      couponCode: prepared.couponCode,
      totalAmount: prepared.totalAmount,
      paymentMethod: "Razorpay",
      orderStatus: "Confirmed",
      paymentStatus: "Payment Success",
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (prepared.coupon) {
      await recordCouponUsage(prepared.coupon._id, userId).catch(() => {});
    }

    return { alreadyVerified: false, order: newOrder };
  } catch (error) {
    await restoreStock(decrementedItems);
    throw error;
  }
};

/**
 * Fetches all orders for admin management with optional status and text search filtering.
 */
const getAllOrders = async ({ search, status } = {}) => {
  const cleanSearch = typeof search === "string" ? search.trim() : "";
  const cleanStatus = typeof status === "string" ? status.trim() : "";

  const query = {};
  if (cleanStatus && cleanStatus !== "All") {
    query.orderStatus = cleanStatus;
  }

  const orders = await Order.find(query)
    .populate("user", "name email")
    .populate("items.product", "name image")
    .sort({ createdAt: -1 });

  if (!cleanSearch) return orders;

  const term = cleanSearch.toLowerCase();
  return orders.filter(
    (order) =>
      String(order.orderId || "").toLowerCase().includes(term) ||
      String(order._id || "").toLowerCase().includes(term) ||
      String(order.user?.name || "").toLowerCase().includes(term) ||
      String(order.user?.email || "").toLowerCase().includes(term) ||
      String(order.shippingAddress?.name || "").toLowerCase().includes(term) ||
      String(order.shippingAddress?.phone || "").toLowerCase().includes(term) ||
      String(order.couponCode || "").toLowerCase().includes(term) ||
      (order.items || []).some((item) =>
        String(item.name || "").toLowerCase().includes(term)
      )
  );
};

/**
 * Lists the authenticated customer's orders enriched with linked return requests.
 */
const getMyOrders = async (userId, { search, status } = {}) => {
  if (!userId) {
    throw new ServiceError(401, "Please login to view your orders");
  }

  const cleanSearch = typeof search === "string" ? search.trim() : "";
  const cleanStatus = typeof status === "string" ? status.trim() : "";

  const filter = { user: userId };
  if (cleanStatus && cleanStatus !== "All") {
    filter.orderStatus = cleanStatus;
  }
  if (cleanSearch) {
    const regex = { $regex: escapeRegex(cleanSearch), $options: "i" };
    filter.$or = [
      { orderId: regex },
      { "items.name": regex },
      { "shippingAddress.name": regex },
      { couponCode: regex },
    ];
  }

  const orders = await Order.find(filter)
    .populate("items.product", "name image returnable returnWindowDays")
    .sort({ createdAt: -1 });

  const orderIds = orders.map((order) => order._id);
  const returnRequests = await ReturnRequest.find({
    orderId: { $in: orderIds },
    userId,
  })
    .populate("productId", "name brand image price")
    .sort({ createdAt: -1 });

  const returnsByOrder = new Map();
  for (const ret of returnRequests) {
    const key = String(ret.orderId);
    if (!returnsByOrder.has(key)) {
      returnsByOrder.set(key, []);
    }
    returnsByOrder.get(key).push(ret);
  }

  return orders.map((order) => {
    const obj = order.toObject();
    obj.returnRequests = returnsByOrder.get(String(order._id)) || [];
    return obj;
  });
};

/**
 * Retrieves a single order by ObjectId or orderId code, enforcing customer ownership unless admin.
 */
const getOrderById = async (identifier, { userId, isAdmin }) => {
  if (!userId) {
    throw new ServiceError(401, "Authentication required");
  }

  const order = mongoose.Types.ObjectId.isValid(identifier)
    ? await Order.findById(identifier)
        .populate("user", "name email phone")
        .populate("items.product", "name brand image returnable returnWindowDays")
    : await Order.findOne({ orderId: identifier })
        .populate("user", "name email phone")
        .populate("items.product", "name brand image returnable returnWindowDays");

  if (!order) {
    throw new ServiceError(404, "Order not found");
  }

  const orderOwnerId = order.user?._id
    ? String(order.user._id)
    : String(order.user);

  if (!isAdmin && orderOwnerId !== String(userId)) {
    throw new ServiceError(403, "You are not authorized to view this order");
  }

  const returnRequests = await ReturnRequest.find({ orderId: order._id })
    .populate("productId", "name brand image price")
    .sort({ createdAt: -1 });

  const orderObj = order.toObject();
  orderObj.returnRequests = returnRequests;
  return orderObj;
};

/**
 * Admin order fulfillment status update; marks Delivered orders as Payment Success and restores stock on Cancel.
 */
const updateOrderStatus = async (id, status, adminUserId) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ServiceError(400, "Invalid order ID");
  }

  const allowedStatuses = [
    "Pending",
    "Confirmed",
    "Shipped",
    "Out for Delivery",
    "Delivered",
    "Cancelled",
  ];

  if (!allowedStatuses.includes(status)) {
    throw new ServiceError(400, "Invalid order status");
  }

  const existingOrder = await Order.findById(id);
  if (!existingOrder) {
    throw new ServiceError(404, "Order not found");
  }

  const updateFields = { orderStatus: status };

  if (status === "Delivered") {
    updateFields.paymentStatus = "Payment Success";
    if (!existingOrder.deliveredAt) {
      updateFields.deliveredAt = new Date();
    }
  }

  const wasAlreadyCancelled = existingOrder.orderStatus === "Cancelled";
  if (status === "Cancelled" && !wasAlreadyCancelled) {
    const now = new Date();
    const isPaid =
      existingOrder.paymentStatus === "Paid" ||
      existingOrder.paymentStatus === "Payment Success";

    updateFields.cancellationReason =
      existingOrder.cancellationReason || "Cancelled by admin";
    updateFields.cancellationDetails = {
      status: isPaid ? "REFUND_INITIATED" : "CANCELLED",
      reason: existingOrder.cancellationReason || "Cancelled by admin",
      comments: "",
      requestedBy: adminUserId || null,
      requestedAt: now,
      cancelledAt: now,
      refund: {
        amount: isPaid ? existingOrder.totalAmount : 0,
        paymentMethod: existingOrder.paymentMethod,
        refundMethod: isPaid ? "ORIGINAL_SOURCE" : "",
        status: isPaid ? "INITIATED" : "NOT_REQUIRED",
        gateway: isPaid ? "manual" : "",
        initiatedBy: isPaid ? adminUserId || null : null,
        initiatedAt: isPaid ? now : null,
      },
      statusHistory: [
        {
          status: "CANCELLED",
          note: "Order cancelled by admin",
          actorId: adminUserId || null,
          actorRole: "admin",
          timestamp: now,
        },
        ...(isPaid
          ? [
              {
                status: "REFUND_INITIATED",
                note: "Refund initiated after admin cancellation",
                actorId: adminUserId || null,
                actorRole: "admin",
                timestamp: now,
              },
            ]
          : []),
      ],
    };

    if (isPaid) {
      updateFields.paymentStatus = "Refund Initiated";
    }
  }

  const order = await Order.findByIdAndUpdate(id, updateFields, {
    returnDocument: "after",
    runValidators: true,
  });

  if (status === "Cancelled" && !wasAlreadyCancelled) {
    await restoreOrderInventory(existingOrder.items);
  }

  return order;
};

/**
 * Cancels an eligible customer order, initiates refund if prepaid, and restores inventory.
 */
const cancelMyOrder = async (id, userId, { reason, comments } = {}) => {
  if (!userId) {
    throw new ServiceError(401, "Please login to cancel an order");
  }

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ServiceError(400, "Invalid order ID");
  }

  const order = await Order.findOne({ _id: id, user: userId });
  if (!order) {
    throw new ServiceError(404, "Order not found");
  }

  if (order.orderStatus === "Cancelled") {
    throw new ServiceError(400, "Order is already cancelled");
  }

  if (order.orderStatus === "Delivered") {
    throw new ServiceError(
      400,
      "Delivered orders cannot be cancelled. Please use the Return Product option if eligible."
    );
  }

  if (!CANCELLABLE_ORDER_STATUSES.includes(order.orderStatus)) {
    throw new ServiceError(
      400,
      `Orders in "${order.orderStatus}" stage cannot be cancelled. Once delivered, you may request a return.`
    );
  }

  const cleanReason = typeof reason === "string" ? reason.trim() : "";
  const cleanComments = typeof comments === "string" ? comments.trim() : "";

  const now = new Date();
  const requestNote = cleanReason
    ? `Cancellation requested: ${cleanReason}${
        cleanComments ? ` (${cleanComments})` : ""
      }`
    : `Cancellation requested by customer${
        cleanComments ? ` (${cleanComments})` : ""
      }`;

  const historyEntries = [
    {
      status: "CANCELLATION_REQUESTED",
      note: requestNote,
      actorId: userId,
      actorRole: "user",
      timestamp: now,
    },
    {
      status: "CANCELLED",
      note: "Order cancelled and inventory restored",
      actorId: userId,
      actorRole: "system",
      timestamp: now,
    },
  ];

  const isPrepaidPaid =
    order.paymentStatus === "Paid" ||
    order.paymentStatus === "Payment Success";

  let finalCancellationStatus = "CANCELLED";
  let refundPayload = {
    amount: 0,
    paymentMethod: order.paymentMethod,
    refundMethod: "",
    refundTransactionId: "",
    idempotencyKey: "",
    status: "NOT_REQUIRED",
    gateway: "",
    notes: "No payment collected (Cash on Delivery)",
    initiatedBy: null,
    initiatedAt: null,
    refundedBy: null,
    refundedAt: null,
  };

  if (isPrepaidPaid) {
    const idempotencyKey = `CANCEL-REFUND-${order._id}`;
    const refundResult = await processGatewayRefund({
      order,
      amount: order.totalAmount,
      idempotencyKey,
      notes: {
        orderId: order.orderId,
        type: "ORDER_CANCELLATION",
      },
    });

    if (refundResult.completed) {
      finalCancellationStatus = "REFUNDED";
      order.paymentStatus = "Refunded";
      historyEntries.push(
        {
          status: "REFUND_INITIATED",
          note: "Refund initiated via payment gateway",
          actorId: userId,
          actorRole: "system",
          timestamp: now,
        },
        {
          status: "REFUNDED",
          note: `Refund completed (${refundResult.transactionId})`,
          actorId: userId,
          actorRole: "system",
          timestamp: now,
        }
      );
      refundPayload = {
        amount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        refundMethod: refundResult.refundMethod,
        refundTransactionId: refundResult.transactionId,
        idempotencyKey,
        status: "COMPLETED",
        gateway: refundResult.gateway,
        notes: "Refund confirmed by payment gateway",
        initiatedBy: userId,
        initiatedAt: now,
        refundedBy: null,
        refundedAt: now,
      };
    } else {
      finalCancellationStatus = "REFUND_INITIATED";
      order.paymentStatus = "Refund Initiated";
      historyEntries.push({
        status: "REFUND_INITIATED",
        note: "Refund initiated; awaiting payment gateway/admin confirmation",
        actorId: userId,
        actorRole: "system",
        timestamp: now,
      });
      refundPayload = {
        amount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        refundMethod: refundResult.refundMethod,
        refundTransactionId: refundResult.transactionId || "",
        idempotencyKey,
        status: "INITIATED",
        gateway: refundResult.gateway,
        notes: "Awaiting verified refund completion",
        initiatedBy: userId,
        initiatedAt: now,
        refundedBy: null,
        refundedAt: null,
      };
    }
  }

  order.orderStatus = "Cancelled";
  order.cancellationReason = cleanReason;
  order.cancellationDetails = {
    status: finalCancellationStatus,
    reason: cleanReason,
    comments: cleanComments,
    requestedBy: userId,
    requestedAt: now,
    cancelledAt: now,
    refund: refundPayload,
    statusHistory: historyEntries,
  };

  await order.save();
  await restoreOrderInventory(order.items);

  return order;
};

/**
 * Initiates a gateway or manual cancellation refund with idempotency checks (Admin).
 */
const initiateCancellationRefund = async (
  id,
  adminUserId,
  { refundMethod, notes } = {}
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ServiceError(400, "Invalid order ID");
  }

  const order = await Order.findById(id);
  if (!order) {
    throw new ServiceError(404, "Order not found");
  }

  if (order.orderStatus !== "Cancelled") {
    throw new ServiceError(
      400,
      "Order must be cancelled before initiating a cancellation refund"
    );
  }

  const currentRefundStatus = order.cancellationDetails?.refund?.status;
  if (
    currentRefundStatus === "COMPLETED" ||
    order.paymentStatus === "Refunded"
  ) {
    throw new ServiceError(
      409,
      "Refund has already been completed for this order"
    );
  }

  if (currentRefundStatus === "INITIATED") {
    throw new ServiceError(409, "Refund is already initiated for this order");
  }

  const now = new Date();
  const idempotencyKey = `CANCEL-REFUND-${order._id}`;
  const chosenMethod =
    refundMethod ||
    (order.paymentMethod === "COD" ? "BANK_TRANSFER" : "ORIGINAL_SOURCE");

  const refundResult = await processGatewayRefund({
    order,
    amount: order.totalAmount,
    idempotencyKey,
    notes: {
      orderId: order.orderId,
      type: "ADMIN_CANCEL_REFUND",
    },
  });

  if (!order.cancellationDetails) {
    order.cancellationDetails = { statusHistory: [] };
  }

  order.cancellationDetails.refund = {
    amount: order.totalAmount,
    paymentMethod: order.paymentMethod,
    refundMethod: chosenMethod || refundResult.refundMethod,
    refundTransactionId: refundResult.transactionId || "",
    idempotencyKey,
    status: refundResult.completed ? "COMPLETED" : "INITIATED",
    gateway: refundResult.gateway,
    notes: notes ? String(notes).trim() : "",
    initiatedBy: adminUserId,
    initiatedAt: now,
    refundedBy: refundResult.completed ? adminUserId : null,
    refundedAt: refundResult.completed ? now : null,
  };

  if (refundResult.completed) {
    order.cancellationDetails.status = "REFUNDED";
    order.paymentStatus = "Refunded";
    order.cancellationDetails.statusHistory.push(
      {
        status: "REFUND_INITIATED",
        note: "Refund initiated by admin",
        actorId: adminUserId,
        actorRole: "admin",
        timestamp: now,
      },
      {
        status: "REFUNDED",
        note: `Refund completed via gateway (${refundResult.transactionId})`,
        actorId: adminUserId,
        actorRole: "admin",
        timestamp: now,
      }
    );
  } else {
    order.cancellationDetails.status = "REFUND_INITIATED";
    order.paymentStatus = "Refund Initiated";
    order.cancellationDetails.statusHistory.push({
      status: "REFUND_INITIATED",
      note: "Manual refund initiated by admin; awaiting verified confirmation",
      actorId: adminUserId,
      actorRole: "admin",
      timestamp: now,
    });
  }

  await order.save();

  return {
    order,
    message: refundResult.completed
      ? "Refund processed via payment gateway"
      : "Refund initiated. Complete manual confirmation with transaction ID.",
  };
};

/**
 * Completes a manual cancellation refund after transaction ID & checkbox verification (Admin).
 */
const completeCancellationRefund = async (
  id,
  adminUserId,
  { refundTransactionId, refundMethod, notes, confirmed } = {}
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ServiceError(400, "Invalid order ID");
  }

  if (!confirmed) {
    throw new ServiceError(400, "Explicit refund confirmation is required");
  }

  if (typeof refundTransactionId !== "string" || !refundTransactionId.trim()) {
    throw new ServiceError(400, "A verified refund transaction ID is required");
  }

  const order = await Order.findById(id);
  if (!order) {
    throw new ServiceError(404, "Order not found");
  }

  if (order.orderStatus !== "Cancelled") {
    throw new ServiceError(
      400,
      "Only cancelled orders can have cancellation refunds completed"
    );
  }

  const refundInfo = order.cancellationDetails?.refund;

  if (refundInfo?.status === "COMPLETED" || order.paymentStatus === "Refunded") {
    throw new ServiceError(
      409,
      "Duplicate refund blocked: order is already refunded"
    );
  }

  if (!refundInfo || refundInfo.status !== "INITIATED") {
    throw new ServiceError(
      400,
      "Refund must be initiated before completing confirmation"
    );
  }

  const now = new Date();
  const cleanTxnId = refundTransactionId.trim();

  order.cancellationDetails.status = "REFUNDED";
  order.cancellationDetails.refund.status = "COMPLETED";
  order.cancellationDetails.refund.refundTransactionId = cleanTxnId;
  if (refundMethod) {
    order.cancellationDetails.refund.refundMethod = refundMethod;
  }
  if (typeof notes === "string" && notes.trim()) {
    order.cancellationDetails.refund.notes = notes.trim();
  }
  order.cancellationDetails.refund.refundedBy = adminUserId;
  order.cancellationDetails.refund.refundedAt = now;

  order.cancellationDetails.statusHistory.push({
    status: "REFUNDED",
    note: `Manual refund verified and completed (Txn: ${cleanTxnId})`,
    actorId: adminUserId,
    actorRole: "admin",
    timestamp: now,
  });

  order.paymentStatus = "Refunded";

  await order.save();
  return order;
};

/**
 * Legacy single-order return request flow kept compatible.
 */
const requestReturnOrder = async (id, userId, reasonInput) => {
  if (!userId) {
    throw new ServiceError(401, "Please login to request a return");
  }

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ServiceError(400, "Invalid order ID");
  }

  const order = await Order.findOne({ _id: id, user: userId });
  if (!order) {
    throw new ServiceError(404, "Order not found");
  }

  if (order.orderStatus !== "Delivered") {
    throw new ServiceError(400, "Only delivered orders can be returned");
  }

  if (
    order.returnRequested ||
    (order.returnStatus && order.returnStatus !== "Not Requested")
  ) {
    throw new ServiceError(
      400,
      "Return has already been requested for this order"
    );
  }

  const reason = typeof reasonInput === "string" ? reasonInput.trim() : "";
  if (!reason) {
    throw new ServiceError(400, "Return reason is mandatory");
  }

  order.returnRequested = true;
  order.returnReason = reason;
  order.returnStatus = "Requested";

  await order.save();
  return order;
};

/**
 * Legacy single-order admin return status update kept compatible.
 */
const updateReturnStatus = async (id, returnStatus) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ServiceError(400, "Invalid order ID");
  }

  const allowedReturnStatuses = ["Requested", "Approved", "Rejected"];
  if (!allowedReturnStatuses.includes(returnStatus)) {
    throw new ServiceError(400, "Invalid return status");
  }

  const order = await Order.findById(id);
  if (!order) {
    throw new ServiceError(404, "Order not found");
  }

  const previousReturnStatus = order.returnStatus;
  order.returnRequested = true;
  order.returnStatus = returnStatus;

  if (returnStatus === "Approved") {
    if (
      order.paymentStatus === "Paid" ||
      order.paymentStatus === "Payment Success"
    ) {
      order.paymentStatus = "Refunded";
    }

    if (previousReturnStatus !== "Approved") {
      await restoreOrderInventory(order.items);
    }
  }

  await order.save();
  return order;
};

/**
 * Resolves and authorizes an order document for PDF invoice generation.
 */
const getOrderForInvoice = async (identifier, { userId, isAdmin }) => {
  if (!userId) {
    throw new ServiceError(401, "Authentication required");
  }

  const order = mongoose.Types.ObjectId.isValid(identifier)
    ? await Order.findById(identifier).populate("user", "name email phone")
    : await Order.findOne({ orderId: identifier }).populate(
        "user",
        "name email phone"
      );

  if (!order) {
    throw new ServiceError(404, "Order not found");
  }

  const orderOwnerId = order.user?._id
    ? String(order.user._id)
    : String(order.user);

  if (!isAdmin && orderOwnerId !== String(userId)) {
    throw new ServiceError(403, "You are not authorized to download this invoice");
  }

  return order;
};

export {
  createCodOrder,
  getRazorpayConfig,
  createRazorpayPaymentOrder,
  verifyAndCreateRazorpayOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  cancelMyOrder,
  initiateCancellationRefund,
  completeCancellationRefund,
  requestReturnOrder,
  updateReturnStatus,
  getOrderForInvoice,
};
export default {
  createCodOrder,
  getRazorpayConfig,
  createRazorpayPaymentOrder,
  verifyAndCreateRazorpayOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  cancelMyOrder,
  initiateCancellationRefund,
  completeCancellationRefund,
  requestReturnOrder,
  updateReturnStatus,
  getOrderForInvoice,
};
