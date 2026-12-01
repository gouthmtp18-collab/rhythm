
const crypto = require("crypto");

const Order = require("../models/Order");
const Product = require("../models/Product");
const razorpay = require("../config/razorpay");

// ========================================
// HELPER: GENERATE ORDER ID
// ========================================

const generateOrderId = () => {
  return (
    "RHYTHM-" +
    Date.now() +
    "-" +
    crypto.randomBytes(3).toString("hex").toUpperCase()
  );
};

// ========================================
// HELPER: VALIDATE ADDRESS
// ========================================

const validateAddress = (shippingAddress) => {
  if (!shippingAddress) {
    return "Please provide a delivery address";
  }

  // Supports both your backend and frontend address field names
  const address = {
    name: shippingAddress.name || shippingAddress.fullName,
    phone: shippingAddress.phone,
    address: shippingAddress.address,
    city: shippingAddress.city,
    state: shippingAddress.state,
    pincode: shippingAddress.pincode,
  };

  const requiredFields = [
    "name",
    "phone",
    "address",
    "city",
    "state",
    "pincode",
  ];

  for (const field of requiredFields) {
    if (!address[field]) {
      return `Please provide ${field} in your delivery address`;
    }
  }

  return null;
};

// ========================================
// HELPER: PREPARE ORDER ITEMS
// ========================================

const prepareOrderItems = async (items) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Your cart is empty");
  }

  const orderItems = [];
  let subtotal = 0;

  for (const item of items) {
    const productId = item.productId || item.product;
    const quantity = Number(item.quantity);

    if (!productId || !Number.isInteger(quantity) || quantity < 1) {
      throw new Error("Invalid product or quantity");
    }

    const product = await Product.findById(productId);

    if (!product) {
      throw new Error("One of the products was not found");
    }

    // Always use the database price
    const price = Number(product.price);

    if (!Number.isFinite(price) || price < 0) {
      throw new Error("Invalid product price");
    }

    const itemTotal = price * quantity;

    subtotal += itemTotal;

    orderItems.push({
      product: product._id,
      name: product.name,
      image: product.image || "",
      price,
      quantity,
      itemTotal,
    });
  }

  // Shipping rule: free shipping above ₹5,000
  const shippingCharge = subtotal >= 5000 ? 0 : 99;

  const tax = 0;
  const discount = 0;

  const totalAmount =
    subtotal + shippingCharge + tax - discount;

  return {
    orderItems,
    subtotal,
    shippingCharge,
    tax,
    discount,
    totalAmount,
  };
};

// ========================================
// CREATE COD ORDER
// ========================================

const createOrder = async (req, res) => {
  try {
    const {
      items,
      shippingAddress,
      paymentMethod,
    } = req.body;

    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login to place an order",
      });
    }

    if (paymentMethod !== "COD") {
      return res.status(400).json({
        success: false,
        message:
          "Use the Razorpay payment endpoint for online payments",
      });
    }

    const addressError = validateAddress(shippingAddress);

    if (addressError) {
      return res.status(400).json({
        success: false,
        message: addressError,
      });
    }

    const prepared = await prepareOrderItems(items);

    const newOrder = await Order.create({
      user: userId,
      orderId: generateOrderId(),

      items: prepared.orderItems,

      shippingAddress: {
        name: shippingAddress.name || shippingAddress.fullName,
        phone: shippingAddress.phone,
        address: shippingAddress.address,
        city: shippingAddress.city,
        state: shippingAddress.state,
        pincode: shippingAddress.pincode,
      },

      subtotal: prepared.subtotal,
      shippingCharge: prepared.shippingCharge,
      tax: prepared.tax,
      discount: prepared.discount,
      totalAmount: prepared.totalAmount,

      paymentMethod: "COD",
      orderStatus: "Confirmed",
      paymentStatus: "Pending",
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order: newOrder,
    });
  } catch (error) {
    console.error("Create COD order error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Something went wrong while placing your order",
    });
  }
};

// ========================================
// CREATE RAZORPAY ORDER
// ========================================

const createRazorpayOrder = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login to make payment",
      });
    }

    // Accept either naming format from the frontend
    const items = req.body.items || req.body.cartItems;

    const shippingAddress =
      req.body.shippingAddress || req.body.address;

    const addressError = validateAddress(shippingAddress);

    if (addressError) {
      return res.status(400).json({
        success: false,
        message: addressError,
      });
    }

    // Calculate amount from MongoDB products
    const prepared = await prepareOrderItems(items);

    // Razorpay accepts amount in paise
    const amountInPaise = Math.round(
      prepared.totalAmount * 100
    );

    if (amountInPaise < 100) {
      return res.status(400).json({
        success: false,
        message: "Payment amount must be at least ₹1",
      });
    }

    // Create Razorpay order
    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `rhythm_${Date.now()}`,

      notes: {
        userId: String(userId),
      },
    });

    // Save a pending order so we can connect the payment
    // to the correct logged-in user and cart.
    const pendingOrder = await Order.create({
      user: userId,
      orderId: generateOrderId(),

      items: prepared.orderItems,

      shippingAddress: {
        name: shippingAddress.name || shippingAddress.fullName,
        phone: shippingAddress.phone,
        address: shippingAddress.address,
        city: shippingAddress.city,
        state: shippingAddress.state,
        pincode: shippingAddress.pincode,
      },

      subtotal: prepared.subtotal,
      shippingCharge: prepared.shippingCharge,
      tax: prepared.tax,
      discount: prepared.discount,
      totalAmount: prepared.totalAmount,

      paymentMethod: "Razorpay",
      orderStatus: "Pending",
      paymentStatus: "Pending",

      razorpayOrderId: razorpayOrder.id,
    });

    return res.status(201).json({
      success: true,
      message: "Razorpay order created successfully",

      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,

      key: process.env.RAZORPAY_KEY_ID,

      order: pendingOrder,
    });
  } catch (error) {
    console.error("Create Razorpay order error:", error);

    return res.status(500).json({
      success: false,
      message:
        error.message || "Unable to create Razorpay payment order",
    });
  }
};

// ========================================
// VERIFY RAZORPAY PAYMENT
// ========================================

const verifyRazorpayPayment = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login to verify payment",
      });
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment verification details are missing",
      });
    }

    // Check whether this payment was already verified
    const alreadyPaidOrder = await Order.findOne({
      razorpayPaymentId: razorpay_payment_id,
      user: userId,
    });

    if (alreadyPaidOrder) {
      return res.status(200).json({
        success: true,
        message: "Payment was already verified",
        order: alreadyPaidOrder,
      });
    }

    // Find the pending order belonging to this user
    const pendingOrder = await Order.findOne({
      razorpayOrderId: razorpay_order_id,
      user: userId,
    });

    if (!pendingOrder) {
      return res.status(404).json({
        success: false,
        message: "Pending order not found",
      });
    }

    if (pendingOrder.paymentStatus === "Paid") {
      return res.status(200).json({
        success: true,
        message: "Payment was already verified",
        order: pendingOrder,
      });
    }

    // Create expected signature
    const expectedSignature = crypto
      .createHmac(
        "sha256",
        process.env.RAZORPAY_KEY_SECRET
      )
      .update(
        `${razorpay_order_id}|${razorpay_payment_id}`
      )
      .digest("hex");

    // Compare signatures safely
    const signatureBuffer = Buffer.from(
      razorpay_signature,
      "utf8"
    );

    const expectedBuffer = Buffer.from(
      expectedSignature,
      "utf8"
    );

    if (
      signatureBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(
        signatureBuffer,
        expectedBuffer
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    // Update the pending order only after valid signature
    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: pendingOrder._id,
        user: userId,
        paymentStatus: "Pending",
      },
      {
        $set: {
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,

          paymentStatus: "Paid",
          orderStatus: "Confirmed",
        },
      },
      {
        new: true,
      }
    );

    // If another verification request updated it first
    if (!updatedOrder) {
      const existingOrder = await Order.findOne({
        razorpayPaymentId: razorpay_payment_id,
        user: userId,
      });

      if (existingOrder) {
        return res.status(200).json({
          success: true,
          message: "Payment was already verified",
          order: existingOrder,
        });
      }

      return res.status(409).json({
        success: false,
        message: "Order payment has already been processed",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully",
      order: updatedOrder,
    });
  } catch (error) {
    console.error("Razorpay verification error:", error);

    return res.status(500).json({
      success: false,
      message:
        error.message || "Payment verification failed",
    });
  }
};

// ========================================
// EXPORT FUNCTIONS
// ========================================

module.exports = {
  createOrder,
  createRazorpayOrder,
  verifyRazorpayPayment,
};
