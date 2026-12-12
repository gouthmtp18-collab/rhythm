const returnService = require("../services/returnService");
const { handleControllerError } = require("../services/serviceError");

// CUSTOMER: CREATE RETURN REQUEST
const createReturnRequest = async (req, res) => {
  try {
    const returnRequest = await returnService.createReturnRequest(
      req.user,
      req.body || {},
      req.files || []
    );

    return res.status(201).json({
      success: true,
      message: "Return request submitted successfully",
      returnRequest,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to submit return request",
      "Create return request error"
    );
  }
};

// CUSTOMER: VIEW OWN RETURN REQUESTS
const getMyReturns = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const returns = await returnService.getMyReturns(userId);

    return res.status(200).json({
      success: true,
      count: returns.length,
      returns,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch return requests",
      "Get my returns error"
    );
  }
};

// CUSTOMER / ADMIN: VIEW SINGLE RETURN DETAILS & TRACKING
const getReturnById = async (req, res) => {
  try {
    const returnRequest = await returnService.getReturnById(req.params.id, {
      userId: req.user?.id || req.user?._id,
      isAdmin: req.user?.role?.toLowerCase() === "admin",
    });

    return res.status(200).json({
      success: true,
      returnRequest,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to load return details",
      "Get return details error"
    );
  }
};

// CUSTOMER: CANCEL RETURN REQUEST (BEFORE PICKUP)
const cancelMyReturn = async (req, res) => {
  try {
    const returnRequest = await returnService.cancelMyReturn(
      req.params.id,
      req.user,
      req.body?.reason
    );

    return res.status(200).json({
      success: true,
      message: "Return request cancelled",
      returnRequest,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to cancel return request",
      "Cancel return error"
    );
  }
};

// ADMIN: VIEW ALL RETURN REQUESTS + STATS + SEARCH + FILTER
const getAllReturnsAdmin = async (req, res) => {
  try {
    const { stats, returns } = await returnService.getAllReturnsAdmin(
      req.query || {}
    );

    return res.status(200).json({
      success: true,
      count: returns.length,
      stats,
      returns,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to load return requests",
      "Admin get returns error"
    );
  }
};

// ADMIN: APPROVE OR REJECT RETURN REQUEST
const decideReturnRequest = async (req, res) => {
  try {
    const returnRequest = await returnService.decideReturnRequest(
      req.params.id,
      req.user,
      req.body || {}
    );

    return res.status(200).json({
      success: true,
      message: `Return request ${String(req.body?.decision || "").toLowerCase()}`,
      returnRequest,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to update return decision",
      "Decide return request error"
    );
  }
};

// ADMIN: SCHEDULE PICKUP & UPDATE SHIPPING STATUS
const updatePickupAndShipping = async (req, res) => {
  try {
    const returnRequest = await returnService.updatePickupAndShipping(
      req.params.id,
      req.user,
      req.body || {}
    );

    return res.status(200).json({
      success: true,
      message: "Pickup and shipping status updated",
      returnRequest,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to update pickup status",
      "Update pickup status error"
    );
  }
};

// ADMIN: CONFIRM WAREHOUSE RECEIPT
const confirmWarehouseReceipt = async (req, res) => {
  try {
    const returnRequest = await returnService.confirmWarehouseReceipt(
      req.params.id,
      req.user,
      req.body?.note
    );

    return res.status(200).json({
      success: true,
      message: "Warehouse receipt confirmed",
      returnRequest,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to confirm warehouse receipt",
      "Warehouse receipt error"
    );
  }
};

// ADMIN: RECORD PRODUCT INSPECTION RESULT
const inspectReturnedProduct = async (req, res) => {
  try {
    const returnRequest = await returnService.inspectReturnedProduct(
      req.params.id,
      req.user,
      req.body || {}
    );

    return res.status(200).json({
      success: true,
      message: "Inspection recorded successfully",
      returnRequest,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to record inspection",
      "Inspect return error"
    );
  }
};

// ADMIN: INITIATE REFUND (WITH IDEMPOTENCY + GATEWAY/MANUAL WORKFLOW)
const initiateReturnRefund = async (req, res) => {
  try {
    const result = await returnService.initiateReturnRefund(
      req.params.id,
      req.user,
      req.body || {}
    );

    return res.status(200).json({
      success: true,
      message: result.message,
      returnRequest: result.returnRequest,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to initiate refund",
      "Initiate return refund error"
    );
  }
};

// ADMIN: COMPLETE / CONFIRM REFUND WITH VERIFIED TRANSACTION ID
const completeReturnRefund = async (req, res) => {
  try {
    const returnRequest = await returnService.completeReturnRefund(
      req.params.id,
      req.user,
      req.body || {}
    );

    return res.status(200).json({
      success: true,
      message: "Refund marked as completed",
      returnRequest,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to complete refund",
      "Complete return refund error"
    );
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
