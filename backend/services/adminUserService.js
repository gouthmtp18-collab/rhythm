import mongoose from "mongoose";
import User from "../models/User.js";
import { ServiceError } from "./serviceError.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Fetches all registered customers sorted newest first.
 */
const listCustomers = async () => {
  return User.find({ role: "user" })
    .select("-password -resetPasswordToken -resetPasswordExpires")
    .sort({ createdAt: -1 });
};

/**
 * Returns total count of registered customers.
 */
const getCustomerCount = async () => {
  return User.countDocuments({ role: "user" });
};

/**
 * Updates editable profile fields on a customer record.
 */
const updateCustomer = async (id, { name, email, phone }) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ServiceError(400, "Invalid customer ID");
  }

  const user = await User.findOne({ _id: id, role: "user" });
  if (!user) {
    throw new ServiceError(404, "Customer not found");
  }

  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim()) {
      throw new ServiceError(400, "Name is required");
    }
    user.name = name.trim();
  }

  if (email !== undefined) {
    if (typeof email !== "string" || !email.trim()) {
      throw new ServiceError(400, "Valid email is required");
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      throw new ServiceError(400, "Valid email is required");
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: user._id },
    });
    if (existingUser) {
      throw new ServiceError(409, "Email already registered");
    }

    user.email = normalizedEmail;
  }

  if (phone !== undefined) {
    if (typeof phone !== "string" || !phone.trim()) {
      throw new ServiceError(400, "Phone is required");
    }
    user.phone = phone.trim();
  }

  try {
    await user.save();
  } catch (error) {
    if (error.code === 11000) {
      throw new ServiceError(409, "Email already registered");
    }
    throw error;
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
  };
};

/**
 * Deletes a customer account by ID.
 */
const deleteCustomer = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ServiceError(400, "Invalid customer ID");
  }

  const user = await User.findOneAndDelete({ _id: id, role: "user" });
  if (!user) {
    throw new ServiceError(404, "Customer not found");
  }

  return user;
};

export { listCustomers, getCustomerCount, updateCustomer, deleteCustomer };
export default {
  listCustomers,
  getCustomerCount,
  updateCustomer,
  deleteCustomer,
};
