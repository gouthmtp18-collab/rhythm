import { z } from "zod";
import { RETURN_REASONS } from "../models/ReturnRequest.js";
import { nonEmptyString } from "./common.js";

export const createReturnBodySchema = z.object({
  orderId: nonEmptyString("Order ID, product ID, and return reason are required"),
  productId: nonEmptyString("Order ID, product ID, and return reason are required"),
  reason: z.enum(RETURN_REASONS, {
    error: "Invalid return reason selected",
  }),
  comments: z.string().max(1000).optional(),
  refundMethod: z.string().optional(),
  beneficiaryDetails: z.string().optional(),
});

export const cancelReturnBodySchema = z.object({
  reason: z.string().optional(),
});

export const decideReturnBodySchema = z
  .object({
    decision: z.enum(["APPROVED", "REJECTED"], {
      error: "Decision must be APPROVED or REJECTED",
    }),
    rejectionReason: z.string().optional(),
    note: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.decision === "REJECTED" &&
      (typeof data.rejectionReason !== "string" || !data.rejectionReason.trim())
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["rejectionReason"],
        message: "Please provide a rejection reason",
      });
    }
  });

export const updatePickupBodySchema = z
  .object({
    status: z.enum(
      ["PICKUP_SCHEDULED", "PICKED_UP", "IN_TRANSIT", "PICKUP_FAILED"],
      { error: "Invalid pickup/shipping status" }
    ),
    courierPartner: z.string().optional(),
    trackingNumber: z.string().optional(),
    scheduledDate: z.any().optional(),
    timeSlot: z.string().optional(),
    failureReason: z.string().optional(),
    notes: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === "PICKUP_SCHEDULED") {
      if (
        typeof data.courierPartner !== "string" ||
        !data.courierPartner.trim() ||
        !data.scheduledDate ||
        Number.isNaN(new Date(data.scheduledDate).getTime())
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["courierPartner"],
          message:
            "Courier partner and scheduled date are required to schedule pickup",
        });
      }
    }

    if (
      data.status === "PICKUP_FAILED" &&
      (typeof data.failureReason !== "string" || !data.failureReason.trim())
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["failureReason"],
        message: "Please specify why the pickup failed",
      });
    }
  });

export const confirmWarehouseBodySchema = z.object({
  note: z.string().optional(),
});

export const inspectReturnBodySchema = z.object({
  condition: z.enum(
    ["GOOD", "DAMAGED", "MISSING_ITEMS", "WRONG_ITEM", "USED"],
    { error: "Valid inspection condition is required" }
  ),
  result: z.enum(["PASSED", "FAILED"], {
    error: "Inspection result must be PASSED or FAILED",
  }),
  notes: z.string().optional(),
  restockApproved: z.boolean().optional(),
});

export const initiateReturnRefundBodySchema = z.object({
  refundMethod: z.string().optional(),
  notes: z.string().optional(),
});

export const completeReturnRefundBodySchema = z.object({
  confirmed: z.literal(true, {
    error: "Manual refund confirmation checkbox must be verified",
  }),
  refundTransactionId: nonEmptyString(
    "Verified refund transaction ID is required"
  ),
  refundMethod: z.string().optional(),
  notes: z.string().optional(),
});
