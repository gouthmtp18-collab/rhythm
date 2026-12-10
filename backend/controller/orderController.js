
const crypto = require("crypto");
const mongoose = require("mongoose");

const Order = require("../models/Order");
const Product = require("../models/Product");
const ReturnRequest = require("../models/ReturnRequest");
const { processGatewayRefund } = require("../config/refundHelper");
const {
  validateAndComputeCoupon,
  recordCouponUsage,
} = require("../config/couponHelper");
const { streamOrderInvoicePdf } = require("../config/invoiceGenerator");

const MAX_CART_PRODUCTS = 5;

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
    const err = new Error("Please login to place an order");
    err.statusCode = 401;
    throw err;
  }

  if (!items || !Array.isArray(items) || items.length === 0) {
    const err = new Error("Your cart is empty");
    err.statusCode = 400;
    throw err;
  }

  if (!shippingAddress || typeof shippingAddress !== "object") {
    const err = new Error("Please provide a delivery address");
    err.statusCode = 400;
    throw err;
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
      const err = new Error(`Please provide ${field} in your delivery address`);
      err.statusCode = 400;
      throw err;
    }
    sanitizedAddress[field] = value.trim();
  }

  if (!["COD", "Razorpay"].includes(paymentMethod)) {
    const err = new Error("Invalid payment method");
    err.statusCode = 400;
    throw err;
  }

  const requestedMap = new Map();
  let totalRequestedQuantity = 0;

  for (const item of items) {
    const productRef = item.productId || item.product;
    const quantity = Number(item.quantity);

    if (!productRef || !Number.isInteger(quantity) || quantity < 1) {
      const err = new Error("Invalid product or quantity");
      err.statusCode = 400;
      throw err;
    }

    totalRequestedQuantity += quantity;
    if (totalRequestedQuantity > MAX_CART_PRODUCTS) {
      const err = new Error(
        `Maximum ${MAX_CART_PRODUCTS} products allowed in cart per order.`
      );
      err.statusCode = 400;
      throw err;
    }

    const product = await resolveProduct(productRef);
    if (!product) {
      const err = new Error("One of the products was not found");
      err.statusCode = 404;
      throw err;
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
      const err = new Error("Invalid product price");
      err.statusCode = 400;
      throw err;
    }

    if (Number(product.stock || 0) < quantity) {
      const err = new Error(
        `${product.name} is out of stock or has insufficient quantity`
      );
      err.statusCode = 400;
      throw err;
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
        const err = new Error(
          `${product.name} is out of stock or has insufficient quantity`
        );
        err.statusCode = 400;
        throw err;
      }
      decrementedItems.push({ productId: product._id, quantity });
    }
    return decrementedItems;
  } catch (err) {
    await restoreStock(decrementedItems);
    throw err;
  }
};

const restoreStock = async (decrementedItems) => {
  for (const dec of decrementedItems) {
    await Product.updateOne(
      { _id: dec.productId },
      { $inc: { stock: dec.quantity } }
    ).catch(() => {});
  }
};

// CREATE ORDER (COD / DIRECT)

const createOrder = async (req, res) => {
  let decrementedItems = [];

  try {
    const { items, shippingAddress, paymentMethod, couponCode } = req.body || {};
    const userId = req.user?._id || req.user?.id;

    if (paymentMethod === "Razorpay") {
      return res.status(400).json({
        success: false,
        message: "Use Razorpay checkout verification to complete online payment",
      });
    }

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

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order: newOrder,
    });
  } catch (error) {
    await restoreStock(decrementedItems);
    if (!error.statusCode) {
      console.error("Create order error:", error);
    }

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Something went wrong while placing your order",
    });
  }
};

// RAZORPAY: GET PUBLIC KEY CONFIG

const getRazorpayKey = async (req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
  return res.status(200).json({
    success: true,
    configured: Boolean(keyId && keySecret),
    keyId,
  });
};

// RAZORPAY: CREATE PAYMENT ORDER

const createRazorpayOrder = async (req, res) => {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return res.status(503).json({
        success: false,
        message:
          "Razorpay gateway keys (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured on the server. Please configure them in backend/.env or use Cash on Delivery.",
      });
    }

    const { items, shippingAddress, couponCode } = req.body || {};
    const userId = req.user?._id || req.user?.id;

    const prepared = await prepareOrderData({
      items,
      shippingAddress,
      paymentMethod: "Razorpay",
      couponCode,
      userId,
    });

    const amountInPaise = Math.round(Number(prepared.totalAmount) * 100);
    if (amountInPaise < 100) {
      return res.status(400).json({
        success: false,
        message: "Order total must be at least ₹1 for online payment",
      });
    }

    const Razorpay = require("razorpay");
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

      console.error("Razorpay gateway order error:", gatewayStatus, gatewayDesc);

      // Never forward upstream 401/403 from Razorpay as backend 401/403 (would log user out)
      const safeStatus =
        gatewayStatus === 401 || gatewayStatus === 403
          ? 502
          : gatewayStatus >= 400 && gatewayStatus < 600
          ? gatewayStatus
          : 502;

      return res.status(safeStatus).json({
        success: false,
        message:
          gatewayStatus === 401
            ? "Razorpay gateway authentication failed. Please verify RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET in backend/.env or use Cash on Delivery."
            : gatewayDesc,
      });
    }

    return res.status(200).json({
      success: true,
      keyId,
      razorpayOrder,
      summary: {
        subtotal: prepared.subtotal,
        discount: prepared.discount,
        couponCode: prepared.couponCode,
        shippingCharge: prepared.shippingCharge,
        totalAmount: prepared.totalAmount,
      },
    });
  } catch (error) {
    if (!error.statusCode) {
      console.error("Create Razorpay order error:", error);
    }
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to initiate Razorpay payment",
    });
  }
};

// RAZORPAY: VERIFY PAYMENT SIGNATURE & CREATE ORDER

const verifyRazorpayPayment = async (req, res) => {
  let decrementedItems = [];

  try {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return res.status(503).json({
        success: false,
        message: "Razorpay gateway secret is not configured on the server.",
      });
    }

    const userId = req.user?._id || req.user?.id;
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      items,
      shippingAddress,
      couponCode,
    } = req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Missing Razorpay payment verification parameters",
      });
    }

    // Idempotency guard for repeated callback requests
    const existingOrder = await Order.findOne({
      razorpayPaymentId: razorpay_payment_id,
    });
    if (existingOrder) {
      return res.status(200).json({
        success: true,
        message: "Payment already verified",
        order: existingOrder,
      });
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
      return res.status(400).json({
        success: false,
        message: "Payment verification failed: invalid signature",
      });
    }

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

    return res.status(201).json({
      success: true,
      message: "Payment verified and order placed successfully",
      order: newOrder,
    });
  } catch (error) {
    await restoreStock(decrementedItems);
    if (!error.statusCode) {
      console.error("Verify Razorpay payment error:", error);
    }
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Payment verification failed",
    });
  }
};


const getAllOrders = async (req, res) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const status = typeof req.query.status === "string" ? req.query.status.trim() : "";

    const query = {};
    if (status && status !== "All") {
      query.orderStatus = status;
    }

    const orders = await Order.find(query)
      .populate("user", "name email")
      .populate("items.product", "name image")
      .sort({ createdAt: -1 });

    const filteredOrders = search
      ? orders.filter((order) => {
          const term = search.toLowerCase();
          return (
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
        })
      : orders;

    return res.status(200).json({
      success: true,
      orders: filteredOrders,
    });

  } catch (error) {
    console.error("Get all orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
};

// GET LOGGED-IN USER'S ORDERS

const getMyOrders = async (req, res) => {
  try {
    // Get logged-in user's ID
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login to view your orders",
      });
    }

    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const status = typeof req.query.status === "string" ? req.query.status.trim() : "";

    const filter = { user: userId };
    if (status && status !== "All") {
      filter.orderStatus = status;
    }
    if (search) {
      const regex = { $regex: escapeRegex(search), $options: "i" };
      filter.$or = [
        { orderId: regex },
        { "items.name": regex },
        { "shippingAddress.name": regex },
        { couponCode: regex },
      ];
    }

    // Fetch only this user's orders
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

    const enrichedOrders = orders.map((order) => {
      const obj = order.toObject();
      obj.returnRequests = returnsByOrder.get(String(order._id)) || [];
      return obj;
    });

    return res.status(200).json({
      success: true,
      count: enrichedOrders.length,
      orders: enrichedOrders,
    });

  } catch (error) {
    console.error("Get my orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your orders",
    });
  }
};

// GET SINGLE ORDER BY ID (CUSTOMER OWNER OR ADMIN)

const getOrderById = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const isAdmin =
      req.user?.role && req.user.role.toLowerCase() === "admin";

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    let order = null;
    if (mongoose.Types.ObjectId.isValid(req.params.id)) {
      order = await Order.findById(req.params.id)
        .populate("user", "name email phone")
        .populate("items.product", "name brand image returnable returnWindowDays");
    } else {
      order = await Order.findOne({ orderId: req.params.id })
        .populate("user", "name email phone")
        .populate("items.product", "name brand image returnable returnWindowDays");
    }

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const orderOwnerId = order.user?._id
      ? String(order.user._id)
      : String(order.user);

    if (!isAdmin && orderOwnerId !== String(userId)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this order",
      });
    }

    const returnRequests = await ReturnRequest.find({
      orderId: order._id,
    })
      .populate("productId", "name brand image price")
      .sort({ createdAt: -1 });

    const orderObj = order.toObject();
    orderObj.returnRequests = returnRequests;

    return res.status(200).json({
      success: true,
      order: orderObj,
    });
  } catch (error) {
    console.error("Get order by ID error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch order details",
    });
  }
};

// UPDATE ORDER STATUS (ADMIN)

const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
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
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const existingOrder = await Order.findById(req.params.id);

    if (!existingOrder) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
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
        requestedBy: req.user?.id || null,
        requestedAt: now,
        cancelledAt: now,
        refund: {
          amount: isPaid ? existingOrder.totalAmount : 0,
          paymentMethod: existingOrder.paymentMethod,
          refundMethod: isPaid ? "ORIGINAL_SOURCE" : "",
          status: isPaid ? "INITIATED" : "NOT_REQUIRED",
          gateway: isPaid ? "manual" : "",
          initiatedBy: isPaid ? req.user?.id || null : null,
          initiatedAt: isPaid ? now : null,
        },
        statusHistory: [
          {
            status: "CANCELLED",
            note: "Order cancelled by admin",
            actorId: req.user?.id || null,
            actorRole: "admin",
            timestamp: now,
          },
          ...(isPaid
            ? [
                {
                  status: "REFUND_INITIATED",
                  note: "Refund initiated after admin cancellation",
                  actorId: req.user?.id || null,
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

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { returnDocument: "after", runValidators: true }
    );

    if (status === "Cancelled" && !wasAlreadyCancelled) {
      for (const item of existingOrder.items || []) {
        if (item.product && item.quantity) {
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } }
          ).catch(() => {});
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    console.error("Update order status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update order status",
    });
  }
};

// CANCEL ORDER (CUSTOMER)

const CANCELLABLE_ORDER_STATUSES = ["Pending", "Confirmed"];

const cancelMyOrder = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login to cancel an order",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      user: userId,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.orderStatus === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Order is already cancelled",
      });
    }

    if (order.orderStatus === "Delivered") {
      return res.status(400).json({
        success: false,
        message:
          "Delivered orders cannot be cancelled. Please use the Return Product option if eligible.",
      });
    }

    if (!CANCELLABLE_ORDER_STATUSES.includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `Orders in "${order.orderStatus}" stage cannot be cancelled. Once delivered, you may request a return.`,
      });
    }

    const reason =
      typeof req.body?.reason === "string" ? req.body.reason.trim() : "";

    const comments =
      typeof req.body?.comments === "string" ? req.body.comments.trim() : "";

    const now = new Date();
    const requestNote = reason
      ? `Cancellation requested: ${reason}${comments ? ` (${comments})` : ""}`
      : `Cancellation requested by customer${comments ? ` (${comments})` : ""}`;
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
    order.cancellationReason = reason;
    order.cancellationDetails = {
      status: finalCancellationStatus,
      reason,
      comments,
      requestedBy: userId,
      requestedAt: now,
      cancelledAt: now,
      refund: refundPayload,
      statusHistory: historyEntries,
    };

    await order.save();

    for (const item of order.items || []) {
      if (item.product && item.quantity) {
        await Product.updateOne(
          { _id: item.product },
          { $inc: { stock: item.quantity } }
        ).catch(() => {});
      }
    }

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      order,
    });
  } catch (error) {
    console.error("Cancel order error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel order",
    });
  }
};

// INITIATE CANCELLATION REFUND (ADMIN)

const initiateCancellationRefund = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.orderStatus !== "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Order must be cancelled before initiating a cancellation refund",
      });
    }

    const currentRefundStatus = order.cancellationDetails?.refund?.status;
    if (
      currentRefundStatus === "COMPLETED" ||
      order.paymentStatus === "Refunded"
    ) {
      return res.status(409).json({
        success: false,
        message: "Refund has already been completed for this order",
      });
    }

    if (currentRefundStatus === "INITIATED") {
      return res.status(409).json({
        success: false,
        message: "Refund is already initiated for this order",
      });
    }

    const now = new Date();
    const idempotencyKey = `CANCEL-REFUND-${order._id}`;
    const refundMethod =
      req.body?.refundMethod ||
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
      refundMethod: refundMethod || refundResult.refundMethod,
      refundTransactionId: refundResult.transactionId || "",
      idempotencyKey,
      status: refundResult.completed ? "COMPLETED" : "INITIATED",
      gateway: refundResult.gateway,
      notes: req.body?.notes ? String(req.body.notes).trim() : "",
      initiatedBy: req.user.id,
      initiatedAt: now,
      refundedBy: refundResult.completed ? req.user.id : null,
      refundedAt: refundResult.completed ? now : null,
    };

    if (refundResult.completed) {
      order.cancellationDetails.status = "REFUNDED";
      order.paymentStatus = "Refunded";
      order.cancellationDetails.statusHistory.push(
        {
          status: "REFUND_INITIATED",
          note: "Refund initiated by admin",
          actorId: req.user.id,
          actorRole: "admin",
          timestamp: now,
        },
        {
          status: "REFUNDED",
          note: `Refund completed via gateway (${refundResult.transactionId})`,
          actorId: req.user.id,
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
        actorId: req.user.id,
        actorRole: "admin",
        timestamp: now,
      });
    }

    await order.save();

    return res.status(200).json({
      success: true,
      message: refundResult.completed
        ? "Refund processed via payment gateway"
        : "Refund initiated. Complete manual confirmation with transaction ID.",
      order,
    });
  } catch (error) {
    console.error("Initiate cancellation refund error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to initiate cancellation refund",
    });
  }
};

// COMPLETE MANUAL CANCELLATION REFUND (ADMIN)

const completeCancellationRefund = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const { refundTransactionId, refundMethod, notes, confirmed } = req.body;

    if (!confirmed) {
      return res.status(400).json({
        success: false,
        message: "Explicit refund confirmation is required",
      });
    }

    if (
      typeof refundTransactionId !== "string" ||
      !refundTransactionId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "A verified refund transaction ID is required",
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.orderStatus !== "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Only cancelled orders can have cancellation refunds completed",
      });
    }

    const refundInfo = order.cancellationDetails?.refund;

    if (
      refundInfo?.status === "COMPLETED" ||
      order.paymentStatus === "Refunded"
    ) {
      return res.status(409).json({
        success: false,
        message: "Duplicate refund blocked: order is already refunded",
      });
    }

    if (!refundInfo || refundInfo.status !== "INITIATED") {
      return res.status(400).json({
        success: false,
        message: "Refund must be initiated before completing confirmation",
      });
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
    order.cancellationDetails.refund.refundedBy = req.user.id;
    order.cancellationDetails.refund.refundedAt = now;

    order.cancellationDetails.statusHistory.push({
      status: "REFUNDED",
      note: `Manual refund verified and completed (Txn: ${cleanTxnId})`,
      actorId: req.user.id,
      actorRole: "admin",
      timestamp: now,
    });

    order.paymentStatus = "Refunded";

    await order.save();

    return res.status(200).json({
      success: true,
      message: "Cancellation refund completed successfully",
      order,
    });
  } catch (error) {
    console.error("Complete cancellation refund error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to complete cancellation refund",
    });
  }
};

// REQUEST RETURN (CUSTOMER)

const requestReturnOrder = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login to request a return",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      user: userId,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.orderStatus !== "Delivered") {
      return res.status(400).json({
        success: false,
        message: "Only delivered orders can be returned",
      });
    }

    if (
      order.returnRequested ||
      (order.returnStatus && order.returnStatus !== "Not Requested")
    ) {
      return res.status(400).json({
        success: false,
        message: "Return has already been requested for this order",
      });
    }

    const reason =
      typeof req.body?.reason === "string" ? req.body.reason.trim() : "";

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: "Return reason is mandatory",
      });
    }

    order.returnRequested = true;
    order.returnReason = reason;
    order.returnStatus = "Requested";

    await order.save();

    return res.status(200).json({
      success: true,
      message: "Return request submitted successfully",
      order,
    });
  } catch (error) {
    console.error("Request return error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit return request",
    });
  }
};

// UPDATE RETURN STATUS (ADMIN)

const updateReturnStatus = async (req, res) => {
  try {
    const { returnStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const allowedReturnStatuses = ["Requested", "Approved", "Rejected"];

    if (!allowedReturnStatuses.includes(returnStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid return status",
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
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
        for (const item of order.items || []) {
          if (item.product && item.quantity) {
            await Product.updateOne(
              { _id: item.product },
              { $inc: { stock: item.quantity } }
            ).catch(() => {});
          }
        }
      }
    }

    await order.save();

    return res.status(200).json({
      success: true,
      message: "Return status updated successfully",
      order,
    });
  } catch (error) {
    console.error("Update return status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update return status",
    });
  }
};

// DOWNLOAD ORDER INVOICE PDF (CUSTOMER OWNER OR ADMIN)

const downloadInvoice = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const isAdmin =
      req.user?.role && req.user.role.toLowerCase() === "admin";

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    let order = null;
    if (mongoose.Types.ObjectId.isValid(req.params.id)) {
      order = await Order.findById(req.params.id).populate("user", "name email phone");
    } else {
      order = await Order.findOne({ orderId: req.params.id }).populate(
        "user",
        "name email phone"
      );
    }

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const orderOwnerId = order.user?._id
      ? String(order.user._id)
      : String(order.user);

    if (!isAdmin && orderOwnerId !== String(userId)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to download this invoice",
      });
    }

    return streamOrderInvoicePdf(order, res);
  } catch (error) {
    console.error("Download invoice error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate PDF invoice",
    });
  }
};

module.exports = {
  createOrder,
  getRazorpayKey,
  createRazorpayOrder,
  verifyRazorpayPayment,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  cancelMyOrder,
  initiateCancellationRefund,
  completeCancellationRefund,
  requestReturnOrder,
  updateReturnStatus,
  downloadInvoice,
};
