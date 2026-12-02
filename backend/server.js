
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");

const productRoutes = require("./routes/productRoutes");
const authRoutes = require("./routes/authRoutes");
const otpRoutes = require("./routes/otpRoutes");
const adminRoutes = require("./routes/adminRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");
const orderRoutes = require("./routes/orderRoute");
const adminUserRoutes = require("./routes/adminUserRoutes");

const transporter = require("./config/email");

const app = express();

// ========================================
// EMAIL CONNECTION
// ========================================

transporter.verify((error, success) => {
  if (error) {
    console.log("EMAIL CONNECTION FAILED:");
    console.log(error);
  } else {
    console.log("EMAIL SERVER IS READY!");
  }
});

// ========================================
// MIDDLEWARE
// ========================================

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);

app.use(express.json());

// ========================================
// HOME API
// ========================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Backend is working successfully",
  });
});

// ========================================
// AUTH TEST API
// ========================================

app.get("/api/auth/test", (req, res) => {
  res.json({
    success: true,
    message: "Auth test route works",
  });
});

// ========================================
// AUTHENTICATION ROUTES
// ========================================

app.use("/api/auth", authRoutes);
app.use("/api/auth", otpRoutes);

// ========================================
// ADMIN USER MANAGEMENT
// ========================================

app.use("/api/admin/users", adminUserRoutes);

// ========================================
// ADMIN ROUTES
// ========================================

app.use("/api/admin", adminRoutes);

// ========================================
// PRODUCT ROUTES
// ========================================

app.use("/api/products", productRoutes);

// ========================================
// WISHLIST ROUTES
// ========================================

app.use("/api/wishlist", wishlistRoutes);

// ========================================
// ORDER ROUTES
// ========================================

app.use("/api/orders", orderRoutes);

// ========================================
// START SERVER
// ========================================

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log("--------------------------------");
      console.log("RHYTHM BACKEND STARTED");
      console.log(`Server running on port ${PORT}`);
      console.log(`http://localhost:${PORT}`);
      console.log("--------------------------------");
    });

  } catch (error) {
    console.error("SERVER STARTUP FAILED:");
    console.error(error);
  }
};

startServer();
