import mongoose from "mongoose";

const RETURN_REASONS = [
  "Defective product",
  "Damaged product",
  "Wrong product delivered",
  "Missing accessories",
  "Product not as described",
  "Other",
];

const RETURN_STATUSES = [
  "RETURN_REQUESTED",
  "APPROVED",
  "REJECTED",
  "PICKUP_SCHEDULED",
  "PICKED_UP",
  "IN_TRANSIT",
  "RECEIVED_AT_WAREHOUSE",
  "INSPECTED",
  "REFUND_INITIATED",
  "REFUNDED",
  "PICKUP_FAILED",
  "RETURN_CANCELLED",
];

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: RETURN_STATUSES,
      required: true,
    },
    note: {
      type: String,
      default: "",
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    actorRole: {
      type: String,
      enum: ["user", "admin", "system"],
      default: "system",
    },
    actorName: {
      type: String,
      default: "",
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const returnRequestSchema = new mongoose.Schema(
  {
    returnId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },

    itemQuantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },

    itemPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    refundEligibleAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    reason: {
      type: String,
      enum: RETURN_REASONS,
      required: true,
    },

    comments: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },

    evidenceImages: [
      {
        type: String,
      },
    ],

    status: {
      type: String,
      enum: RETURN_STATUSES,
      default: "RETURN_REQUESTED",
      index: true,
    },

    rejectionReason: {
      type: String,
      trim: true,
      default: "",
    },

    pickupDetails: {
      courierPartner: {
        type: String,
        trim: true,
        default: "",
      },
      trackingNumber: {
        type: String,
        trim: true,
        default: "",
      },
      scheduledDate: {
        type: Date,
        default: null,
      },
      timeSlot: {
        type: String,
        trim: true,
        default: "",
      },
      pickupAddress: {
        name: { type: String, default: "" },
        phone: { type: String, default: "" },
        address: { type: String, default: "" },
        city: { type: String, default: "" },
        state: { type: String, default: "" },
        pincode: { type: String, default: "" },
      },
      pickedUpAt: {
        type: Date,
        default: null,
      },
      inTransitAt: {
        type: Date,
        default: null,
      },
      failureReason: {
        type: String,
        trim: true,
        default: "",
      },
      notes: {
        type: String,
        trim: true,
        default: "",
      },
    },

    inspectionDetails: {
      receivedAt: {
        type: Date,
        default: null,
      },
      receivedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      inspectedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      inspectedAt: {
        type: Date,
        default: null,
      },
      condition: {
        type: String,
        enum: [
          "PENDING",
          "GOOD",
          "DAMAGED",
          "MISSING_ITEMS",
          "WRONG_ITEM",
          "USED",
        ],
        default: "PENDING",
      },
      result: {
        type: String,
        enum: ["PENDING", "PASSED", "FAILED"],
        default: "PENDING",
      },
      notes: {
        type: String,
        trim: true,
        default: "",
      },
      restockApproved: {
        type: Boolean,
        default: false,
      },
      inventoryRestocked: {
        type: Boolean,
        default: false,
      },
    },

    refundDetails: {
      amount: {
        type: Number,
        default: 0,
        min: 0,
      },
      paymentMethod: {
        type: String,
        default: "",
      },
      refundMethod: {
        type: String,
        enum: [
          "ORIGINAL_SOURCE",
          "BANK_TRANSFER",
          "UPI",
          "STORE_CREDIT",
          "MANUAL",
          "",
        ],
        default: "",
      },
      beneficiaryDetails: {
        type: String,
        trim: true,
        default: "",
      },
      refundTransactionId: {
        type: String,
        trim: true,
        default: "",
      },
      idempotencyKey: {
        type: String,
        sparse: true,
        index: true,
      },
      status: {
        type: String,
        enum: ["NOT_INITIATED", "INITIATED", "COMPLETED", "FAILED"],
        default: "NOT_INITIATED",
      },
      gateway: {
        type: String,
        default: "",
      },
      notes: {
        type: String,
        trim: true,
        default: "",
      },
      initiatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      initiatedAt: {
        type: Date,
        default: null,
      },
      refundedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      refundedAt: {
        type: Date,
        default: null,
      },
    },

    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

returnRequestSchema.index({ orderId: 1, productId: 1 });
returnRequestSchema.index({ userId: 1, createdAt: -1 });
returnRequestSchema.index({ status: 1, createdAt: -1 });

const ReturnRequest = mongoose.model("ReturnRequest", returnRequestSchema);
ReturnRequest.RETURN_REASONS = RETURN_REASONS;
ReturnRequest.RETURN_STATUSES = RETURN_STATUSES;

export { RETURN_REASONS, RETURN_STATUSES };
export default ReturnRequest;

