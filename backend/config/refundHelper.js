/**
 * Attempts an automated Razorpay refund when gateway credentials and a payment ID exist.
 * Falls back to an auditable manual refund workflow when no payment gateway is configured
 * or when the order was paid via Cash on Delivery.
 */
const processGatewayRefund = async ({
  order,
  amount,
  idempotencyKey,
  notes = {},
}) => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (
    order?.paymentMethod === "Razorpay" &&
    order?.razorpayPaymentId &&
    keyId &&
    keySecret
  ) {
    const Razorpay = require("razorpay");
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    let refund;
    try {
      refund = await razorpay.payments.refund(order.razorpayPaymentId, {
        amount: Math.round(Number(amount) * 100),
        speed: "normal",
        notes: {
          ...notes,
          idempotencyKey,
        },
      });
    } catch (gatewayError) {
      const gatewayDesc =
        gatewayError?.error?.description ||
        gatewayError?.message ||
        "Razorpay refund request failed";
      const err = new Error(gatewayDesc);
      const gatewayStatus = Number(gatewayError?.statusCode || 502);
      err.statusCode =
        gatewayStatus === 401 || gatewayStatus === 403 ? 502 : gatewayStatus;
      throw err;
    }

    const isProcessed = refund?.status === "processed";

    return {
      gateway: "razorpay",
      refundMethod: "ORIGINAL_SOURCE",
      transactionId: refund?.id || "",
      completed: isProcessed,
      gatewayResponseStatus: refund?.status || "created",
    };
  }

  return {
    gateway: "manual",
    refundMethod:
      order?.paymentMethod === "COD" ? "BANK_TRANSFER" : "ORIGINAL_SOURCE",
    transactionId: "",
    completed: false,
    gatewayResponseStatus: "manual_verification_required",
  };
};

module.exports = {
  processGatewayRefund,
};

