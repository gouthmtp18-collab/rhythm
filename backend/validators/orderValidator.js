import { z } from "zod";
import { nonEmptyString, objectIdSchema } from "./common.js";

const MAX_CART_PRODUCTS = 5;

const productRefSchema = z.union([
  z.string().trim().min(1),
  z.number().int().positive(),
]);

const orderItemSchema = z
  .object({
    productId: productRefSchema.optional(),
    product: productRefSchema.optional(),
    quantity: z.coerce
      .number({ error: "Invalid product or quantity" })
      .int("Invalid product or quantity")
      .min(1, "Invalid product or quantity"),
  })
  .refine((item) => Boolean(item.productId || item.product), {
    message: "Invalid product or quantity",
  });

const shippingAddressSchema = z.object(
  {
    name: nonEmptyString("Please provide name in your delivery address"),
    phone: nonEmptyString("Please provide phone in your delivery address"),
    address: nonEmptyString("Please provide address in your delivery address"),
    city: nonEmptyString("Please provide city in your delivery address"),
    state: nonEmptyString("Please provide state in your delivery address"),
    pincode: nonEmptyString("Please provide pincode in your delivery address"),
  },
  { error: "Please provide a delivery address" }
);

const validateMaxTotalQuantity = (items, ctx) => {
  const totalQty = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  if (totalQty > MAX_CART_PRODUCTS) {
    ctx.addIssue({
      code: "custom",
      path: ["items"],
      message: `Maximum ${MAX_CART_PRODUCTS} products allowed in cart per order.`,
    });
  }
};

export const orderIdParamSchema = z.object({
  id: objectIdSchema("order ID"),
});

export const createOrderBodySchema = z
  .object({
    items: z
      .array(orderItemSchema, { error: "Your cart is empty" })
      .min(1, "Your cart is empty"),
    shippingAddress: shippingAddressSchema,
    paymentMethod: z
      .enum(["COD", "Razorpay"], { error: "Invalid payment method" })
      .optional()
      .default("COD"),
    couponCode: z.string().optional().default(""),
  })
  .superRefine((data, ctx) => {
    validateMaxTotalQuantity(data.items, ctx);
  });

export const createRazorpayOrderBodySchema = z
  .object({
    items: z
      .array(orderItemSchema, { error: "Your cart is empty" })
      .min(1, "Your cart is empty"),
    shippingAddress: shippingAddressSchema,
    couponCode: z.string().optional().default(""),
  })
  .superRefine((data, ctx) => {
    validateMaxTotalQuantity(data.items, ctx);
  });

export const verifyRazorpayBodySchema = z
  .object({
    razorpay_order_id: nonEmptyString(
      "Missing Razorpay payment verification parameters"
    ),
    razorpay_payment_id: nonEmptyString(
      "Missing Razorpay payment verification parameters"
    ),
    razorpay_signature: nonEmptyString(
      "Missing Razorpay payment verification parameters"
    ),
    items: z
      .array(orderItemSchema, { error: "Your cart is empty" })
      .min(1, "Your cart is empty"),
    shippingAddress: shippingAddressSchema,
    couponCode: z.string().optional().default(""),
  })
  .superRefine((data, ctx) => {
    validateMaxTotalQuantity(data.items, ctx);
  });

export const updateOrderStatusBodySchema = z.object({
  status: z.enum(
    ["Pending", "Confirmed", "Shipped", "Out for Delivery", "Delivered", "Cancelled"],
    { error: "Invalid order status" }
  ),
});

export const cancelOrderBodySchema = z.object({
  reason: z.string().optional(),
  comments: z.string().optional(),
});

export const initiateCancellationRefundBodySchema = z.object({
  refundMethod: z.string().optional(),
  notes: z.string().optional(),
});

export const completeCancellationRefundBodySchema = z.object({
  confirmed: z.literal(true, {
    error: "Explicit refund confirmation is required",
  }),
  refundTransactionId: nonEmptyString(
    "A verified refund transaction ID is required"
  ),
  refundMethod: z.string().optional(),
  notes: z.string().optional(),
});

export const requestReturnOrderBodySchema = z.object({
  reason: nonEmptyString("Return reason is mandatory"),
});

export const updateReturnStatusBodySchema = z.object({
  returnStatus: z.enum(["Requested", "Approved", "Rejected"], {
    error: "Invalid return status",
  }),
});
