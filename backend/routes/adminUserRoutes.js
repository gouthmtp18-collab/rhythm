
const express = require("express");
const router = express.Router();

const {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
} = require("../controllers/adminUserController");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

// Protect every route
router.use(authMiddleware);
router.use(adminMiddleware);

// GET all customers
router.get("/", getAllUsers);

// CREATE customer
router.post("/", createUser);

// UPDATE customer
router.put("/:id", updateUser);

// DELETE customer
router.delete("/:id", deleteUser);

module.exports = router;
