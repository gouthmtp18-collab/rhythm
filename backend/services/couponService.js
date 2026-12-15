import mongoose from "mongoose";
import Coupon from "../models/Coupon.js";
import { validateAndComputeCoupon } from "../config/couponHelper.js";
import { ServiceError } from "./serviceError.js";

const escapeRegex = (value) =>
  String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Returns active, unexpired coupons with remaining global quota for storefront display.
 */
const getAvailableCoupons = async () => {
  const now = new Date();
  return Coupon.find({
    isActive: true,
    expiresAt: { $gt: now },
    $or: [
      { usageLimit: null },
      { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
    ],
  })
    .select(
      "code description discountType discountValue minOrderAmount maxDiscount expiresAt"
    )
    .sort({ discountValue: -1, expiresAt: 1 });
};

/**
 * Validates a coupon code against subtotal and user redemption count.
 */
const validateCouponForSubtotal = async ({ code, subtotal, userId }) => {
  const numericSubtotal = Number(subtotal);
  if (!Number.isFinite(numericSubtotal) || numericSubtotal <= 0) {
    throw new ServiceError(400, "Cart subtotal must be greater than zero");
  }

  const { coupon, discountAmount } = await validateAndComputeCoupon({
    code,
    subtotal: numericSubtotal,
    userId,
  });

  return {
    message: `Coupon ${coupon.code} applied`,
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minOrderAmount: coupon.minOrderAmount,
      maxDiscount: coupon.maxDiscount,
    },
    discountAmount,
  };
};

/**
 * Lists all coupons for admin management with optional search query.
 */
const getAllCoupons = async (search = "") => {
  const trimmed = typeof search === "string" ? search.trim() : "";
  const filter = trimmed
    ? {
        $or: [
          { code: { $regex: escapeRegex(trimmed), $options: "i" } },
          { description: { $regex: escapeRegex(trimmed), $options: "i" } },
        ],
      }
    : {};

  return Coupon.find(filter).sort({ createdAt: -1 });
};

/**
 * Validates input and creates a new promo coupon.
 */
const createCoupon = async ({
  code,
  description,
  discountType,
  discountValue,
  minOrderAmount,
  maxDiscount,
  expiresAt,
  usageLimit,
  perUserLimit,
  isActive,
}) => {
  const normalizedCode =
    typeof code === "string" ? code.trim().toUpperCase() : "";
  if (!normalizedCode || !/^[A-Z0-9_-]{3,24}$/.test(normalizedCode)) {
    throw new ServiceError(
      400,
      "Coupon code must be 3-24 alphanumeric characters (or - / _)"
    );
  }

  if (!["PERCENT", "FLAT"].includes(discountType)) {
    throw new ServiceError(400, "Discount type must be PERCENT or FLAT");
  }

  const numericDiscount = Number(discountValue);
  if (
    !Number.isFinite(numericDiscount) ||
    numericDiscount < 1 ||
    (discountType === "PERCENT" && numericDiscount > 100)
  ) {
    throw new ServiceError(
      400,
      discountType === "PERCENT"
        ? "Percentage discount must be between 1 and 100"
        : "Flat discount must be at least 1"
    );
  }

  const expiryDate = expiresAt ? new Date(expiresAt) : null;
  if (!expiryDate || Number.isNaN(expiryDate.getTime())) {
    throw new ServiceError(400, "Please provide a valid expiry date");
  }

  const existing = await Coupon.findOne({ code: normalizedCode });
  if (existing) {
    throw new ServiceError(409, `Coupon code "${normalizedCode}" already exists`);
  }

  return Coupon.create({
    code: normalizedCode,
    description: typeof description === "string" ? description.trim() : "",
    discountType,
    discountValue: numericDiscount,
    minOrderAmount: minOrderAmount ? Math.max(0, Number(minOrderAmount)) : 0,
    maxDiscount:
      maxDiscount !== undefined && maxDiscount !== "" && maxDiscount !== null
        ? Math.max(0, Number(maxDiscount))
        : null,
    expiresAt: expiryDate,
    usageLimit:
      usageLimit !== undefined && usageLimit !== "" && usageLimit !== null
        ? Math.max(1, Number(usageLimit))
        : null,
    perUserLimit: perUserLimit ? Math.max(1, Number(perUserLimit)) : 1,
    isActive: isActive !== undefined ? Boolean(isActive) : true,
  });
};

/**
 * Updates editable fields on an existing coupon.
 */
const updateCoupon = async (
  id,
  {
    description,
    discountType,
    discountValue,
    minOrderAmount,
    maxDiscount,
    expiresAt,
    usageLimit,
    perUserLimit,
    isActive,
  }
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ServiceError(400, "Invalid coupon ID");
  }

  const coupon = await Coupon.findById(id);
  if (!coupon) {
    throw new ServiceError(404, "Coupon not found");
  }

  if (description !== undefined) {
    coupon.description = String(description).trim();
  }
  if (discountType !== undefined) {
    if (!["PERCENT", "FLAT"].includes(discountType)) {
      throw new ServiceError(400, "Invalid discount type");
    }
    coupon.discountType = discountType;
  }
  if (discountValue !== undefined) {
    const numericDiscount = Number(discountValue);
    if (
      !Number.isFinite(numericDiscount) ||
      numericDiscount < 1 ||
      (coupon.discountType === "PERCENT" && numericDiscount > 100)
    ) {
      throw new ServiceError(400, "Invalid discount value");
    }
    coupon.discountValue = numericDiscount;
  }
  if (minOrderAmount !== undefined) {
    coupon.minOrderAmount = Math.max(0, Number(minOrderAmount) || 0);
  }
  if (maxDiscount !== undefined) {
    coupon.maxDiscount =
      maxDiscount === "" || maxDiscount === null
        ? null
        : Math.max(0, Number(maxDiscount));
  }
  if (expiresAt !== undefined) {
    const expiryDate = new Date(expiresAt);
    if (Number.isNaN(expiryDate.getTime())) {
      throw new ServiceError(400, "Invalid expiry date");
    }
    coupon.expiresAt = expiryDate;
  }
  if (usageLimit !== undefined) {
    coupon.usageLimit =
      usageLimit === "" || usageLimit === null
        ? null
        : Math.max(1, Number(usageLimit));
  }
  if (perUserLimit !== undefined) {
    coupon.perUserLimit = Math.max(1, Number(perUserLimit) || 1);
  }
  if (isActive !== undefined) {
    coupon.isActive = Boolean(isActive);
  }

  await coupon.save();
  return coupon;
};

/**
 * Deletes a coupon by ID.
 */
const deleteCoupon = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ServiceError(400, "Invalid coupon ID");
  }

  const deleted = await Coupon.findByIdAndDelete(id);
  if (!deleted) {
    throw new ServiceError(404, "Coupon not found");
  }
  return deleted;
};

export {
  getAvailableCoupons,
  validateCouponForSubtotal,
  getAllCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
};
export default {
  getAvailableCoupons,
  validateCouponForSubtotal,
  getAllCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
};
