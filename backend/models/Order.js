
const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    // Customer who placed the order
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Unique order number
    orderId: {
      type: String,
      required: true,
      unique: true,
    },

    // Products ordered by the customer
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },

        name: {
          type: String,
          required: true,
        },

        image: {
          type: String,
          default: "",
        },

        price: {
          type: Number,
          required: true,
        },

        quantity: {
          type: Number,
          required: true,
          min: 1,
        },

        itemTotal: {
          type: Number,
          required: true,
        },
      },
    ],

    // Delivery address saved with the order
    shippingAddress: {
      name: {
        type: String,
        required: true,
      },

      phone: {
        type: String,
        required: true,
      },

      address: {
        type: String,
        required: true,
      },

      city: {
        type: String,
        required: true,
      },

      state: {
        type: String,
        required: true,
      },

      pincode: {
        type: String,
        required: true,
      },
    },

    // Price calculation
    subtotal: {
      type: Number,
      required: true,
    },

    shippingCharge: {
      type: Number,
      default: 0,
    },

    tax: {
      type: Number,
      default: 0,
    },

    discount: {
      type: Number,
      default: 0,
    },

    couponCode: {
      type: String,
      default: "",
      trim: true,
      uppercase: true,
    },

    totalAmount: {
      type: Number,
      required: true,
    },

    // Payment information
    paymentMethod: {
      type: String,
      enum: ["COD", "Razorpay"],
      required: true,
    },

    paymentStatus: {
      type: String,
      enum: [
        "Pending",
        "Paid",
        "Payment Success",
        "Refund Initiated",
        "Failed",
        "Refunded",
      ],
      default: "Pending",
    },

    // Order status
    orderStatus: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Shipped",
        "Out for Delivery",
        "Delivered",
        "Cancelled",
      ],
      default: "Pending",
    },

    deliveredAt: {
      type: Date,
      default: null,
    },

    // Razorpay information
    razorpayOrderId: {
      type: String,
      default: null,
    },

    razorpayPaymentId: {
      type: String,
      default: null,
    },

    razorpaySignature: {
      type: String,
      default: null,
    },

    // Cancellation information
    cancellationReason: {
      type: String,
      default: "",
    },

    cancellationDetails: {
      status: {
        type: String,
        enum: [
          "NONE",
          "CANCELLATION_REQUESTED",
          "CANCELLED",
          "REFUND_INITIATED",
          "REFUNDED",
        ],
        default: "NONE",
      },
      reason: {
        type: String,
        default: "",
      },
      comments: {
        type: String,
        default: "",
      },
      requestedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      requestedAt: {
        type: Date,
        default: null,
      },
      cancelledAt: {
        type: Date,
        default: null,
      },
      refund: {
        amount: {
          type: Number,
          default: 0,
        },
        paymentMethod: {
          type: String,
          default: "",
        },
        refundMethod: {
          type: String,
          default: "",
        },
        refundTransactionId: {
          type: String,
          default: "",
        },
        idempotencyKey: {
          type: String,
          default: "",
        },
        status: {
          type: String,
          enum: [
            "NOT_REQUIRED",
            "PENDING",
            "INITIATED",
            "COMPLETED",
            "FAILED",
          ],
          default: "NOT_REQUIRED",
        },
        gateway: {
          type: String,
          default: "",
        },
        notes: {
          type: String,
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
      statusHistory: [
        {
          status: {
            type: String,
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
          timestamp: {
            type: Date,
            default: Date.now,
          },
        },
      ],
    },

    // Return information
    returnRequested: {
      type: Boolean,
      default: false,
    },

    returnReason: {
      type: String,
      default: "",
    },

    returnStatus: {
      type: String,
      enum: ["Not Requested", "Requested", "Approved", "Rejected"],
      default: "Not Requested",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Order", orderSchema);
