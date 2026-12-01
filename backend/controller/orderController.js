
const crypto = require("crypto");

const Order = require("../models/Order");
const Product = require("../models/Product");

// ========================================
// CREATE ORDER
// ========================================

const createOrder = async (req, res) => {
  try {
    const {
      items,
      shippingAddress,
      paymentMethod,
    } = req.body;

    // Get logged-in user's ID
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login to place an order",
      });
    }

    // Validate request
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty",
      });
    }

    if (!shippingAddress) {
      return res.status(400).json({
        success: false,
        message: "Please provide a delivery address",
      });
    }

    const requiredAddressFields = [
      "name",
      "phone",
      "address",
      "city",
      "state",
      "pincode",
    ];

    for (const field of requiredAddressFields) {
      if (!shippingAddress[field]) {
        return res.status(400).json({
          success: false,
          message: `Please provide ${field} in your delivery address`,
        });
      }
    }

    if (!["COD", "Razorpay"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    // ========================================
    // FETCH PRODUCTS FROM DATABASE
    // ========================================

    const orderItems = [];

    let subtotal = 0;

    for (const item of items) {
      const productId = item.productId || item.product;
      const quantity = Number(item.quantity);

      if (!productId || !Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          success: false,
          message: "Invalid product or quantity",
        });
      }

      const product = await Product.findById(productId);

      if (!product) {
        return res.status(404).json({
          success: false,
          message: "One of the products was not found",
        });
      }

      // Use the actual database price
      const price = Number(product.price);

      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid product price",
        });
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

    // ========================================
    // CALCULATE TOTAL
    // ========================================

    // Example shipping rule:
    // Free shipping for orders above ₹5,000
    // Otherwise ₹99 shipping

    const shippingCharge = subtotal >= 5000 ? 0 : 99;

    const tax = 0;
    const discount = 0;

    const totalAmount =
      subtotal + shippingCharge + tax - discount;

    // ========================================
    // CREATE ORDER
    // ========================================

    const orderId =
      "RHYTHM-" +
      Date.now() +
      "-" +
      crypto.randomBytes(3).toString("hex").toUpperCase();

    const newOrder = await Order.create({
      user: userId,
      orderId,
      items: orderItems,
      shippingAddress,
      subtotal,
      shippingCharge,
      tax,
      discount,
      totalAmount,
      paymentMethod,

      // COD orders are confirmed after placement
      orderStatus:
        paymentMethod === "COD" ? "Confirmed" : "Pending",

      paymentStatus: "Pending",
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order: newOrder,
    });
  } catch (error) {
    console.error("Create order error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while placing your order",
    });
  }
};

module.exports = {
  createOrder,
};
