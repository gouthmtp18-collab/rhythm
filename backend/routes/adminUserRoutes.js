
import express from "express";

import {
  getAllUsers,
  getUserCount,
  updateUser,
  deleteUser,
} from "../controller/adminUsercontroller.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

router.use(authMiddleware);
router.use(adminMiddleware);

router.get("/count", getUserCount);
router.get("/", getAllUsers);
router.put("/:id", updateUser);
router.delete("/:id", deleteUser);

export default router;
