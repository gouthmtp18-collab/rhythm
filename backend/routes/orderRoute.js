
const express = require("express");

const router = express.Router();

const { createOrder } = require("../controller/orderController");

const authMiddleware = require("../middleware/authMiddleware");

// Create a new order
router.post("/", authMiddleware, createOrder);

module.exports = router;
