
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

router.use(authMiddleware);
router.use(adminMiddleware);

router.get("/count", getUserCount);
router.get("/", getAllUsers);
router.put("/:id", updateUser);
router.delete("/:id", deleteUser);

module.exports = router;
