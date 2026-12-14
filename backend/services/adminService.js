const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Product = require("../models/Product");
const {
  assertNotLocked,
  recordFailedAttempt,
  clearFailedAttempts,
} = require("./loginAttemptService");
const { ServiceError } = require("./serviceError");

/**
 * Returns total number of catalog products for admin overview.
 */
const getTotalProducts = async () => {
  return Product.countDocuments();
};

/**
 * Authenticates an admin user and issues a signed JWT.
 */
const loginAdmin = async ({ email, password }) => {
  if (!email || !password) {
    throw new ServiceError(400, "Email and password are required");
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const admin = await User.findOne({
    email: normalizedEmail,
    role: "admin",
  });

  await assertNotLocked(admin, normalizedEmail, "admin");

  if (!admin) {
    await recordFailedAttempt(null, normalizedEmail, "Invalid admin credentials", "admin");
  }

  const passwordMatch = await bcrypt.compare(password, admin.password);
  if (!passwordMatch) {
    await recordFailedAttempt(admin, normalizedEmail, "Invalid admin credentials", "admin");
  }

  await clearFailedAttempts(admin, normalizedEmail, "admin");

  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing from backend environment");
    throw new ServiceError(500, "Server authentication configuration error");
  }

  const token = jwt.sign(
    {
      id: admin._id,
      email: admin.email,
      role: "admin",
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );

  return {
    token,
    admin: {
      id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
  };
};

module.exports = {
  getTotalProducts,
  loginAdmin,
};
