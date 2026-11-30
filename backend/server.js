
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const productRoutes = require("./routes/productRoutes");

const authRoutes = require("./routes/authRoutes");
const otpRoutes = require("./routes/otpRoutes");

const transporter = require("./config/email");
const adminRoutes = require("./routes/adminRoutes");

const wishlistRoutes = require("./routes/wishlistRoutes");
const orderRoutes = require("./routes/orderRoutes");
const app = express();

// Email connection
transporter.verify((error, success) => {
  if (error) {
    console.log("EMAIL CONNECTION FAILED:");
    console.log(error);
  } else {
    console.log("EMAIL SERVER IS READY!");
  }
});

// Middleware
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials : true,
  })
);

app.use(express.json());

// Home API
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Backend is working successfully",
  });
});
app.get("/api/auth/test", (req, res) => {
  res.json({
    success: true,
    message: "Auth test route works"
  });
});
// Authentication routes
app.use("/api/auth", authRoutes);

// Admin routes
app.use("/api/admin", adminRoutes);

// Product routes
app.use("/api/products", productRoutes);

// OTP routes
app.use("/api/auth", otpRoutes);

app.use("/api/wishlist", wishlistRoutes);
app.use("/api/orders", orderRoutes);


// Start server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
  }
};

startServer();
