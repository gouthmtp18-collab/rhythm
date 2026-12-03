
const crypto = require("crypto");
const mongoose = require("mongoose");

const Order = require("../models/Order");
const Product = require("../models/Product");

const resolveProduct = async (productRef) => {
  if (mongoose.Types.ObjectId.isValid(productRef)) {
    const byId = await Product.findById(productRef);
    if (byId) return byId;
  }

  const numericId = Number(productRef);
  if (Number.isInteger(numericId) && numericId > 0) {
    return Product.findOne({ id: numericId });
  }

  return null;
};

// ========================================
// CREATE ORDER
// ========================================

const createOrder = async (req, res) => {
  const decrementedItems = [];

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

    if (!shippingAddress || typeof shippingAddress !== "object") {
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

    const sanitizedAddress = {};

    for (const field of requiredAddressFields) {
      const value = shippingAddress[field];
      if (typeof value !== "string" || !value.trim()) {
        return res.status(400).json({
          success: false,
          message: `Please provide ${field} in your delivery address`,
        });
      }
      sanitizedAddress[field] = value.trim();
    }

    if (!["COD", "Razorpay"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    // Aggregate quantities per product to check stock accurately
    const requestedMap = new Map();

    for (const item of items) {
      const productRef = item.productId || item.product;
      const quantity = Number(item.quantity);

      if (!productRef || !Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          success: false,
          message: "Invalid product or quantity",
        });
      }

      const product = await resolveProduct(productRef);

      if (!product) {
        return res.status(404).json({
          success: false,
          message: "One of the products was not found",
        });
      }

      const key = product._id.toString();
      const existing = requestedMap.get(key);
      if (existing) {
        existing.quantity += quantity;
      } else {
        requestedMap.set(key, { product, quantity });
      }
    }

    // ========================================
    // CHECK & DEDUCT STOCK ATOMICALLY
    // ========================================

    const orderItems = [];
    let subtotal = 0;

    for (const { product, quantity } of requestedMap.values()) {
      const price = Number(product.price);

      if (!Number.isFinite(price) || price < 0) {
        for (const dec of decrementedItems) {
          await Product.updateOne(
            { _id: dec.productId },
            { $inc: { stock: dec.quantity } }
          );
        }
        return res.status(400).json({
          success: false,
          message: "Invalid product price",
        });
      }

      const updatedProduct = await Product.findOneAndUpdate(
        { _id: product._id, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true }
      );

      if (!updatedProduct) {
        for (const dec of decrementedItems) {
          await Product.updateOne(
            { _id: dec.productId },
            { $inc: { stock: dec.quantity } }
          );
        }
        return res.status(400).json({
          success: false,
          message: `${product.name} is out of stock or has insufficient quantity`,
        });
      }

      decrementedItems.push({ productId: product._id, quantity });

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

    // Free shipping for orders ₹5,000 and above, otherwise ₹99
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
      shippingAddress: sanitizedAddress,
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
    for (const dec of decrementedItems) {
      await Product.updateOne(
        { _id: dec.productId },
        { $inc: { stock: dec.quantity } }
      ).catch(() => {});
    }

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
// UPDATE ORDER STATUS (ADMIN)
// ========================================

const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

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
