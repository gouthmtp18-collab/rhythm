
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


const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .populate("items.product", "name image")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      orders,
    });

  } catch (error) {
    console.error("Get all orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
};

// ========================================
// GET LOGGED-IN USER'S ORDERS
// ========================================

const getMyOrders = async (req, res) => {
  try {
    // Get logged-in user's ID
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login to view your orders",
      });
    }

    // Fetch only this user's orders
    const orders = await Order.find({
      user: userId,
    })
      .populate("items.product", "name image")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });

  } catch (error) {
    console.error("Get my orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your orders",
    });
  }
};

// ========================================
// GET ALL ORDERS (ADMIN)
// ========================================




const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "Pending",
      "Confirmed",
      "Shipped",
      "Out for Delivery",
      "Delivered",
      "Cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { orderStatus: status },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    console.error("Update order status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update order status",
    });
  }
};
module.exports = {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
};
