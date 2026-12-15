
import "dotenv/config";

import express from "express";
import cors from "cors";

import connectDB from "./config/db.js";
import logger, { httpLogger } from "./config/logger.js";

import productRoutes from "./routes/productRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import otpRoutes from "./routes/otpRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import orderRoutes from "./routes/orderRoute.js";
import returnRoutes from "./routes/returnRoutes.js";
import adminUserRoutes from "./routes/adminUserRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";

import transporter from "./config/email.js";

const app = express();

logger.info(
  { googleClientIdLoaded: Boolean(process.env.GOOGLE_CLIENT_ID) },
  "Environment initialized"
);

// EMAIL CONNECTION

transporter.verify((error) => {
  if (error) {
    logger.warn({ err: error }, "Email connection failed");
  } else {
    logger.info("Email server is ready");
  }
});

// MIDDLEWARE

const allowedOrigins = [
  process.env.FRONTEND_URL,
  "http://localhost:5173",
  "http://localhost:5174",
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(httpLogger);

// HOME API

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Backend is working successfully",
  });
});

// AUTH TEST API

app.get("/api/auth/test", (req, res) => {
  res.json({
    success: true,
    message: "Auth test route works",
  });
});

// AUTHENTICATION ROUTES

app.use("/api/auth", authRoutes);
app.use("/api/auth", otpRoutes);

// ADMIN USER MANAGEMENT

app.use("/api/admin/users", adminUserRoutes);

// ADMIN ROUTES

app.use("/api/admin", adminRoutes);

// PRODUCT ROUTES

app.use("/api/products", productRoutes);

// WISHLIST ROUTES

app.use("/api/wishlist", wishlistRoutes);

// ORDER ROUTES

app.use("/api/orders", orderRoutes);

// RETURN & REFUND ROUTES

app.use("/api/returns", returnRoutes);

// COUPON ROUTES

app.use("/api/coupons", couponRoutes);

// API 404 HANDLER (JSON)

app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ERROR HANDLING MIDDLEWARE

app.use((err, req, res, next) => {
  if (err && err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      success: false,
      message: "Image size must be less than 5 MB",
    });
  }

  if (err) {
    return res.status(err.status || 400).json({
      success: false,
      message: err.message || "Request failed",
    });
  }

  next();
});

// START SERVER

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      logger.info(
        { port: PORT, url: `http://localhost:${PORT}` },
        "RHYTHM backend started"
      );
    });
  } catch (error) {
    logger.fatal({ err: error }, "Server startup failed");
  }
};

startServer();
export default app;
