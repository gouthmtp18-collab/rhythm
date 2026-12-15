
import express from "express";

import {
  getAllUsers,
  getUserCount,
  updateUser,
  deleteUser,
} from "../controller/adminUsercontroller.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";
import validateRequest from "../middleware/validateMiddleware.js";
import {
  customerIdParamSchema,
  updateCustomerBodySchema,
} from "../validators/adminValidator.js";

const router = express.Router();

router.use(authMiddleware);
router.use(adminMiddleware);

router.get("/count", getUserCount);
router.get("/", getAllUsers);
router.put(
  "/:id",
  validateRequest({ params: customerIdParamSchema, body: updateCustomerBodySchema }),
  updateUser
);
router.delete(
  "/:id",
  validateRequest({ params: customerIdParamSchema }),
  deleteUser
);

export default router;
