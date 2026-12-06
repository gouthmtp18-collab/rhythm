
const crypto = require("crypto");
const mongoose = require("mongoose");

const Order = require("../models/Order");
const Product = require("../models/Product");
const ReturnRequest = require("../models/ReturnRequest");
const { processGatewayRefund } = require("../config/refundHelper");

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

// CREATE ORDER

const createOrder = async (req, res) => {
  const decrementedItems = [];

  try {
    const {
      items,
      shippingAddress,
      paymentMethod,
    } = req.body;

    // Get logged-in user's ID
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login to place an order",
      });
    }

    // Validate request
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty",
      });
    }

    if (!shippingAddress || typeof shippingAddress !== "object") {
      return res.status(400).json({
        success: false,
        message: "Please provide a delivery address",
      });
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
        return res.status(400).json({
          success: false,
          message: `Please provide ${field} in your delivery address`,
        });
      }
      sanitizedAddress[field] = value.trim();
    }

    if (!["COD", "Razorpay"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    // Aggregate quantities per product to check stock accurately
    const requestedMap = new Map();

    for (const item of items) {
      const productRef = item.productId || item.product;
      const quantity = Number(item.quantity);

      if (!productRef || !Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          success: false,
          message: "Invalid product or quantity",
        });
      }

      const product = await resolveProduct(productRef);

      if (!product) {
        return res.status(404).json({
          success: false,
          message: "One of the products was not found",
        });
      }

      const key = product._id.toString();
      const existing = requestedMap.get(key);
      if (existing) {
        existing.quantity += quantity;
      } else {
        requestedMap.set(key, { product, quantity });
      }
    }

    // CHECK & DEDUCT STOCK ATOMICALLY

    const orderItems = [];
    let subtotal = 0;

    for (const { product, quantity } of requestedMap.values()) {
      const price = Number(product.price);

      if (!Number.isFinite(price) || price < 0) {
        for (const dec of decrementedItems) {
          await Product.updateOne(
            { _id: dec.productId },
            { $inc: { stock: dec.quantity } }
          );
        }
        return res.status(400).json({
          success: false,
          message: "Invalid product price",
        });
      }

      const updatedProduct = await Product.findOneAndUpdate(
        { _id: product._id, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true }
      );

      if (!updatedProduct) {
        for (const dec of decrementedItems) {
          await Product.updateOne(
            { _id: dec.productId },
            { $inc: { stock: dec.quantity } }
          );
        }
        return res.status(400).json({
          success: false,
          message: `${product.name} is out of stock or has insufficient quantity`,
        });
      }

      decrementedItems.push({ productId: product._id, quantity });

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

    // CALCULATE TOTAL

    // Free shipping for orders ₹5,000 and above, otherwise ₹99
    const shippingCharge = subtotal >= 5000 ? 0 : 99;

    const tax = 0;
    const discount = 0;

    const totalAmount =
      subtotal + shippingCharge + tax - discount;

    // CREATE ORDER

    const orderId =
      "RHYTHM-" +
      Date.now() +
      "-" +
      crypto.randomBytes(3).toString("hex").toUpperCase();

    const newOrder = await Order.create({
      user: userId,
      orderId,
      items: orderItems,
      shippingAddress: sanitizedAddress,
      subtotal,
      shippingCharge,
      tax,
      discount,
      totalAmount,
      paymentMethod,

      // COD orders are confirmed after placement
      orderStatus:
        paymentMethod === "COD" ? "Confirmed" : "Pending",

      paymentStatus: "Pending",
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order: newOrder,
    });
  } catch (error) {
    for (const dec of decrementedItems) {
      await Product.updateOne(
        { _id: dec.productId },
        { $inc: { stock: dec.quantity } }
      ).catch(() => {});
    }

    console.error("Create order error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while placing your order",
    });
  }
};


const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .populate("items.product", "name image")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      orders,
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

    // Fetch only this user's orders
    const orders = await Order.find({
      user: userId,
    })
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
      { new: true, runValidators: true }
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
      typeof req.body?.reason === "string" && req.body.reason.trim()
        ? req.body.reason.trim()
        : "";

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: "Please select or provide a cancellation reason",
      });
    }

    const comments =
      typeof req.body?.comments === "string" ? req.body.comments.trim() : "";

    const now = new Date();
    const historyEntries = [
      {
        status: "CANCELLATION_REQUESTED",
        note: `Cancellation requested: ${reason}${comments ? ` (${comments})` : ""}`,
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
      typeof req.body?.reason === "string" && req.body.reason.trim()
        ? req.body.reason.trim()
        : "Customer requested a return";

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

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  cancelMyOrder,
  initiateCancellationRefund,
  completeCancellationRefund,
  requestReturnOrder,
  updateReturnStatus,
};
