const mongoose = require("mongoose");
const Coupon = require("../models/Coupon");
const { validateAndComputeCoupon } = require("../config/couponHelper");

const escapeRegex = (value) =>
  String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// CUSTOMER: LIST AVAILABLE COUPONS
const getAvailableCoupons = async (req, res) => {
  try {
    const now = new Date();
    const coupons = await Coupon.find({
      isActive: true,
      expiresAt: { $gt: now },
      $or: [
        { usageLimit: null },
        { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
      ],
    })
      .select("code description discountType discountValue minOrderAmount maxDiscount expiresAt")
      .sort({ discountValue: -1, expiresAt: 1 });

    return res.status(200).json({
      success: true,
      coupons,
    });
  } catch (error) {
    console.error("Get available coupons error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load coupons",
    });
  }
};

// CUSTOMER: VALIDATE COUPON FOR SUBTOTAL
const validateCoupon = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { code, subtotal } = req.body || {};

    const numericSubtotal = Number(subtotal);
    if (!Number.isFinite(numericSubtotal) || numericSubtotal <= 0) {
      return res.status(400).json({
        success: false,
        message: "Cart subtotal must be greater than zero",
      });
    }

    const { coupon, discountAmount } = await validateAndComputeCoupon({
      code,
      subtotal: numericSubtotal,
      userId,
    });

    return res.status(200).json({
      success: true,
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
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to validate coupon",
    });
  }
};

// ADMIN: LIST ALL COUPONS
const getAllCoupons = async (req, res) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const filter = search
      ? {
          $or: [
            { code: { $regex: escapeRegex(search), $options: "i" } },
            { description: { $regex: escapeRegex(search), $options: "i" } },
          ],
        }
      : {};

    const coupons = await Coupon.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      coupons,
    });
  } catch (error) {
    console.error("Get all coupons error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch coupons",
    });
  }
};

// ADMIN: CREATE COUPON
const createCoupon = async (req, res) => {
  try {
    const {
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
    } = req.body || {};

    const normalizedCode = typeof code === "string" ? code.trim().toUpperCase() : "";
    if (!normalizedCode || !/^[A-Z0-9_-]{3,24}$/.test(normalizedCode)) {
      return res.status(400).json({
        success: false,
        message: "Coupon code must be 3-24 alphanumeric characters (or - / _)",
      });
    }

    if (!["PERCENT", "FLAT"].includes(discountType)) {
      return res.status(400).json({
        success: false,
        message: "Discount type must be PERCENT or FLAT",
      });
    }

    const numericDiscount = Number(discountValue);
    if (
      !Number.isFinite(numericDiscount) ||
      numericDiscount < 1 ||
      (discountType === "PERCENT" && numericDiscount > 100)
    ) {
      return res.status(400).json({
        success: false,
        message:
          discountType === "PERCENT"
            ? "Percentage discount must be between 1 and 100"
            : "Flat discount must be at least 1",
      });
    }

    const expiryDate = expiresAt ? new Date(expiresAt) : null;
    if (!expiryDate || Number.isNaN(expiryDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid expiry date",
      });
    }

    const existing = await Coupon.findOne({ code: normalizedCode });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Coupon code "${normalizedCode}" already exists`,
      });
    }

    const coupon = await Coupon.create({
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

    return res.status(201).json({
      success: true,
      message: "Coupon created successfully",
      coupon,
    });
  } catch (error) {
    console.error("Create coupon error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create coupon",
    });
  }
};

// ADMIN: UPDATE / TOGGLE COUPON
const updateCoupon = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid coupon ID",
      });
    }

    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found",
      });
    }

    const {
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscount,
      expiresAt,
      usageLimit,
      perUserLimit,
      isActive,
    } = req.body || {};

    if (description !== undefined) {
      coupon.description = String(description).trim();
    }
    if (discountType !== undefined) {
      if (!["PERCENT", "FLAT"].includes(discountType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid discount type",
        });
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
        return res.status(400).json({
          success: false,
          message: "Invalid discount value",
        });
      }
      coupon.discountValue = numericDiscount;
    }
    if (minOrderAmount !== undefined) {
      coupon.minOrderAmount = Math.max(0, Number(minOrderAmount) || 0);
    }
    if (maxDiscount !== undefined) {
      coupon.maxDiscount =
        maxDiscount === "" || maxDiscount === null ? null : Math.max(0, Number(maxDiscount));
    }
    if (expiresAt !== undefined) {
      const expiryDate = new Date(expiresAt);
      if (Number.isNaN(expiryDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid expiry date",
        });
      }
      coupon.expiresAt = expiryDate;
    }
    if (usageLimit !== undefined) {
      coupon.usageLimit =
        usageLimit === "" || usageLimit === null ? null : Math.max(1, Number(usageLimit));
    }
    if (perUserLimit !== undefined) {
      coupon.perUserLimit = Math.max(1, Number(perUserLimit) || 1);
    }
    if (isActive !== undefined) {
      coupon.isActive = Boolean(isActive);
    }

    await coupon.save();

    return res.status(200).json({
      success: true,
      message: "Coupon updated successfully",
      coupon,
    });
  } catch (error) {
    console.error("Update coupon error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update coupon",
    });
  }
};

// ADMIN: DELETE COUPON
const deleteCoupon = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid coupon ID",
      });
    }

    const deleted = await Coupon.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Coupon deleted successfully",
    });
  } catch (error) {
    console.error("Delete coupon error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete coupon",
    });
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
