const orderService = require("../services/orderService");
const { handleControllerError } = require("../services/serviceError");
const { streamOrderInvoicePdf } = require("../config/invoiceGenerator");

const getUserId = (req) => req.user?._id || req.user?.id;
const isAdminUser = (req) =>
  Boolean(req.user?.role && req.user.role.toLowerCase() === "admin");

// CREATE ORDER (COD / DIRECT)
const createOrder = async (req, res) => {
  try {
    const { items, shippingAddress, paymentMethod, couponCode } = req.body || {};
    const order = await orderService.createCodOrder({
      userId: getUserId(req),
      items,
      shippingAddress,
      paymentMethod,
      couponCode,
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Something went wrong while placing your order",
      "Create order error"
    );
  }
};

// RAZORPAY: GET PUBLIC KEY CONFIG
const getRazorpayKey = async (req, res) => {
  const config = orderService.getRazorpayConfig();
  return res.status(200).json({
    success: true,
    ...config,
  });
};

// RAZORPAY: CREATE PAYMENT ORDER
const createRazorpayOrder = async (req, res) => {
  try {
    const { items, shippingAddress, couponCode } = req.body || {};
    const result = await orderService.createRazorpayPaymentOrder({
      userId: getUserId(req),
      items,
      shippingAddress,
      couponCode,
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to initiate Razorpay payment",
      "Create Razorpay order error"
    );
  }
};

// RAZORPAY: VERIFY PAYMENT SIGNATURE & CREATE ORDER
const verifyRazorpayPayment = async (req, res) => {
  try {
    const result = await orderService.verifyAndCreateRazorpayOrder({
      userId: getUserId(req),
      ...(req.body || {}),
    });

    return res.status(result.alreadyVerified ? 200 : 201).json({
      success: true,
      message: result.alreadyVerified
        ? "Payment already verified"
        : "Payment verified and order placed successfully",
      order: result.order,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Payment verification failed",
      "Verify Razorpay payment error"
    );
  }
};

// ADMIN: GET ALL ORDERS
const getAllOrders = async (req, res) => {
  try {
    const orders = await orderService.getAllOrders({
      search: req.query.search,
      status: req.query.status,
    });
    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch orders",
      "Get all orders error"
    );
  }
};

// GET LOGGED-IN USER'S ORDERS
const getMyOrders = async (req, res) => {
  try {
    const orders = await orderService.getMyOrders(getUserId(req), {
      search: req.query.search,
      status: req.query.status,
    });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch your orders",
      "Get my orders error"
    );
  }
};

// GET SINGLE ORDER BY ID (CUSTOMER OWNER OR ADMIN)
const getOrderById = async (req, res) => {
  try {
    const order = await orderService.getOrderById(req.params.id, {
      userId: getUserId(req),
      isAdmin: isAdminUser(req),
    });

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch order details",
      "Get order by ID error"
    );
  }
};

// UPDATE ORDER STATUS (ADMIN)
const updateOrderStatus = async (req, res) => {
  try {
    const order = await orderService.updateOrderStatus(
      req.params.id,
      req.body?.status,
      getUserId(req)
    );

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to update order status",
      "Update order status error"
    );
  }
};

// CANCEL ORDER (CUSTOMER)
const cancelMyOrder = async (req, res) => {
  try {
    const order = await orderService.cancelMyOrder(
      req.params.id,
      getUserId(req),
      req.body || {}
    );

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      order,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to cancel order",
      "Cancel order error"
    );
  }
};

// INITIATE CANCELLATION REFUND (ADMIN)
const initiateCancellationRefund = async (req, res) => {
  try {
    const result = await orderService.initiateCancellationRefund(
      req.params.id,
      getUserId(req),
      req.body || {}
    );

    return res.status(200).json({
      success: true,
      message: result.message,
      order: result.order,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to initiate cancellation refund",
      "Initiate cancellation refund error"
    );
  }
};

// COMPLETE MANUAL CANCELLATION REFUND (ADMIN)
const completeCancellationRefund = async (req, res) => {
  try {
    const order = await orderService.completeCancellationRefund(
      req.params.id,
      getUserId(req),
      req.body || {}
    );

    return res.status(200).json({
      success: true,
      message: "Cancellation refund completed successfully",
      order,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to complete cancellation refund",
      "Complete cancellation refund error"
    );
  }
};

// REQUEST RETURN (CUSTOMER - LEGACY)
const requestReturnOrder = async (req, res) => {
  try {
    const order = await orderService.requestReturnOrder(
      req.params.id,
      getUserId(req),
      req.body?.reason
    );

    return res.status(200).json({
      success: true,
      message: "Return request submitted successfully",
      order,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to submit return request",
      "Request return error"
    );
  }
};

// UPDATE RETURN STATUS (ADMIN - LEGACY)
const updateReturnStatus = async (req, res) => {
  try {
    const order = await orderService.updateReturnStatus(
      req.params.id,
      req.body?.returnStatus
    );

    return res.status(200).json({
      success: true,
      message: "Return status updated successfully",
      order,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to update return status",
      "Update return status error"
    );
  }
};

// DOWNLOAD ORDER INVOICE PDF (CUSTOMER OWNER OR ADMIN)
const downloadInvoice = async (req, res) => {
  try {
    const order = await orderService.getOrderForInvoice(req.params.id, {
      userId: getUserId(req),
      isAdmin: isAdminUser(req),
    });

    return streamOrderInvoicePdf(order, res);
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to generate PDF invoice",
      "Download invoice error"
    );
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
