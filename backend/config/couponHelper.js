const Coupon = require("../models/Coupon");

/**
 * Validates a coupon code against order subtotal and user eligibility,
 * returning the matched Coupon document and server-calculated discount amount.
 */
const validateAndComputeCoupon = async ({ code, subtotal, userId }) => {
  const normalizedCode = typeof code === "string" ? code.trim().toUpperCase() : "";
  if (!normalizedCode) {
    const err = new Error("Please enter a coupon code");
    err.statusCode = 400;
    throw err;
  }

  const coupon = await Coupon.findOne({ code: normalizedCode });
  if (!coupon) {
    const err = new Error("Invalid coupon code");
    err.statusCode = 404;
    throw err;
  }

  if (!coupon.isActive) {
    const err = new Error("This coupon is currently inactive");
    err.statusCode = 400;
    throw err;
  }

  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() <= Date.now()) {
    const err = new Error("This coupon has expired");
    err.statusCode = 400;
    throw err;
  }

  const numericSubtotal = Number(subtotal || 0);
  if (numericSubtotal < Number(coupon.minOrderAmount || 0)) {
    const err = new Error(
      `Minimum order amount of ₹${Number(coupon.minOrderAmount).toLocaleString("en-IN")} required for ${coupon.code}`
    );
    err.statusCode = 400;
    throw err;
  }

  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    const err = new Error("This coupon has reached its usage limit");
    err.statusCode = 400;
    throw err;
  }

  if (userId) {
    const userEntry = (coupon.usedBy || []).find(
      (entry) => String(entry.user) === String(userId)
    );
    const userCount = userEntry ? Number(userEntry.count || 0) : 0;
    const perUserLimit = Number(coupon.perUserLimit || 1);

    if (userCount >= perUserLimit) {
      const err = new Error("You have already used this coupon");
      err.statusCode = 400;
      throw err;
    }
  }

  let discountAmount = 0;
  if (coupon.discountType === "PERCENT") {
    discountAmount = Math.round((numericSubtotal * Number(coupon.discountValue)) / 100);
    if (coupon.maxDiscount !== null && Number(coupon.maxDiscount) > 0) {
      discountAmount = Math.min(discountAmount, Number(coupon.maxDiscount));
    }
  } else {
    discountAmount = Number(coupon.discountValue);
  }

  discountAmount = Math.max(0, Math.min(discountAmount, numericSubtotal));

  return {
    coupon,
    discountAmount,
  };
};

/**
 * Records coupon redemption atomically after an order is confirmed.
 */
const recordCouponUsage = async (couponId, userId) => {
  if (!couponId || !userId) return;

  const updatedExisting = await Coupon.findOneAndUpdate(
    { _id: couponId, "usedBy.user": userId },
    {
      $inc: {
        usedCount: 1,
        "usedBy.$.count": 1,
      },
    }
  );

  if (!updatedExisting) {
    await Coupon.findByIdAndUpdate(couponId, {
      $inc: { usedCount: 1 },
      $push: {
        usedBy: {
          user: userId,
          count: 1,
        },
      },
    });
  }
};

module.exports = {
  validateAndComputeCoupon,
  recordCouponUsage,
};
