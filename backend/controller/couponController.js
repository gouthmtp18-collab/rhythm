const couponService = require("../services/couponService");
const { handleControllerError } = require("../services/serviceError");

// CUSTOMER: LIST AVAILABLE COUPONS
const getAvailableCoupons = async (req, res) => {
  try {
    const coupons = await couponService.getAvailableCoupons();
    return res.status(200).json({
      success: true,
      coupons,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to load coupons",
      "Get available coupons error"
    );
  }
};

// CUSTOMER: VALIDATE COUPON FOR SUBTOTAL
const validateCoupon = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { code, subtotal } = req.body || {};
    const result = await couponService.validateCouponForSubtotal({
      code,
      subtotal,
      userId,
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleControllerError(res, error, "Unable to validate coupon");
  }
};

// ADMIN: LIST ALL COUPONS
const getAllCoupons = async (req, res) => {
  try {
    const coupons = await couponService.getAllCoupons(req.query.search);
    return res.status(200).json({
      success: true,
      coupons,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch coupons",
      "Get all coupons error"
    );
  }
};

// ADMIN: CREATE COUPON
const createCoupon = async (req, res) => {
  try {
    const coupon = await couponService.createCoupon(req.body || {});
    return res.status(201).json({
      success: true,
      message: "Coupon created successfully",
      coupon,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to create coupon",
      "Create coupon error"
    );
  }
};

// ADMIN: UPDATE / TOGGLE COUPON
const updateCoupon = async (req, res) => {
  try {
    const coupon = await couponService.updateCoupon(
      req.params.id,
      req.body || {}
    );
    return res.status(200).json({
      success: true,
      message: "Coupon updated successfully",
      coupon,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to update coupon",
      "Update coupon error"
    );
  }
};

// ADMIN: DELETE COUPON
const deleteCoupon = async (req, res) => {
  try {
    await couponService.deleteCoupon(req.params.id);
    return res.status(200).json({
      success: true,
      message: "Coupon deleted successfully",
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to delete coupon",
      "Delete coupon error"
    );
  }
};

module.exports = {
  getAvailableCoupons,
  validateCoupon,
  getAllCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
};
