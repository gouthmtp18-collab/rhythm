import { z } from "zod";
import { nonEmptyString, objectIdSchema } from "./common.js";

export const couponIdParamSchema = z.object({
  id: objectIdSchema("coupon ID"),
});

export const validateCouponBodySchema = z.object({
  code: nonEmptyString("Please enter a coupon code").transform((s) =>
    s.toUpperCase()
  ),
  subtotal: z.coerce
    .number({ error: "Cart subtotal must be greater than zero" })
    .refine((n) => Number.isFinite(n) && n > 0, {
      message: "Cart subtotal must be greater than zero",
    }),
});

export const createCouponBodySchema = z
  .object({
    code: z
      .string({ error: "Coupon code must be 3-24 alphanumeric characters (or - / _)" })
      .trim()
      .transform((s) => s.toUpperCase())
      .refine((s) => /^[A-Z0-9_-]{3,24}$/.test(s), {
        message: "Coupon code must be 3-24 alphanumeric characters (or - / _)",
      }),
    description: z.string().trim().optional().default(""),
    discountType: z.enum(["PERCENT", "FLAT"], {
      error: "Discount type must be PERCENT or FLAT",
    }),
    discountValue: z.coerce
      .number({ error: "Discount value must be a valid number" })
      .refine((n) => Number.isFinite(n) && n >= 1, {
        message: "Discount value must be at least 1",
      }),
    minOrderAmount: z.preprocess(
      (v) => (v === "" || v === undefined || v === null ? 0 : Math.max(0, Number(v))),
      z.number().min(0)
    ),
    maxDiscount: z.preprocess(
      (v) => (v === "" || v === undefined || v === null ? null : Math.max(0, Number(v))),
      z.number().min(0).nullable()
    ),
    expiresAt: z
      .any()
      .refine(
        (v) => Boolean(v) && !Number.isNaN(new Date(v).getTime()),
        "Please provide a valid expiry date"
      )
      .transform((v) => new Date(v)),
    usageLimit: z.preprocess(
      (v) => (v === "" || v === undefined || v === null ? null : Math.max(1, Number(v))),
      z.number().min(1).nullable()
    ),
    perUserLimit: z.preprocess(
      (v) => (v === "" || v === undefined || v === null ? 1 : Math.max(1, Number(v))),
      z.number().min(1)
    ),
    isActive: z.boolean().optional().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.discountType === "PERCENT" && data.discountValue > 100) {
      ctx.addIssue({
        code: "custom",
        path: ["discountValue"],
        message: "Percentage discount must be between 1 and 100",
      });
    }
  });

export const updateCouponBodySchema = z.object({
  description: z.string().trim().optional(),
  discountType: z
    .enum(["PERCENT", "FLAT"], { error: "Invalid discount type" })
    .optional(),
  discountValue: z.coerce
    .number({ error: "Invalid discount value" })
    .refine((n) => Number.isFinite(n) && n >= 1, {
      message: "Invalid discount value",
    })
    .optional(),
  minOrderAmount: z.coerce.number().optional(),
  maxDiscount: z
    .union([z.literal(""), z.null(), z.coerce.number()])
    .optional(),
  expiresAt: z
    .any()
    .optional()
    .refine(
      (v) => v === undefined || !Number.isNaN(new Date(v).getTime()),
      "Invalid expiry date"
    ),
  usageLimit: z
    .union([z.literal(""), z.null(), z.coerce.number()])
    .optional(),
  perUserLimit: z.coerce.number().optional(),
  isActive: z.boolean().optional(),
});
