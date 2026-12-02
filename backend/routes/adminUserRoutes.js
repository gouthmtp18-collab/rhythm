
const express = require("express");
const router = express.Router();

const {
  getAllUsers,
  getUserCount,
  updateUser,
  deleteUser,
} = require("../controller/adminUsercontroller");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

// Only admin can access these routes
router.use(authMiddleware);
router.use(adminMiddleware);

// Get all registered customers
router.get("/", getAllUsers);

// Update customer
router.put("/:id", updateUser);

// Delete customer
router.delete("/:id", deleteUser);

module.exports = router;
