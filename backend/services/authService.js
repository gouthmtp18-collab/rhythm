import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";

import User from "../models/User.js";
import Otp from "../models/Otp.js";
import transporter from "../config/email.js";
import otpService from "./otpService.js";
import {
  assertNotLocked,
  recordFailedAttempt,
  clearFailedAttempts,
} from "./loginAttemptService.js";
import {
  isValidS3ImageUrl,
  uploadImageBuffer,
} from "./uploadService.js";
import logger from "../config/logger.js";
import { ServiceError } from "./serviceError.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validatePassword = (password) => {
  if (typeof password !== "string" || password.length < 6) {
    return "Password must be at least 6 characters";
  }

  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter";
  }

  const specialCharacters = '!@#$%^&*(),.?":{}|<>_-+=\\[]/~;';
  if (![...password].some((char) => specialCharacters.includes(char))) {
    return "Password must contain at least one special character";
  }

  return null;
};

const signUserToken = (user) => {
  if (!process.env.JWT_SECRET) {
    logger.error("JWT_SECRET is missing from backend environment");
    throw new ServiceError(500, "Server authentication configuration error");
  }

  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
};

/**
 * Validates signup fields and triggers OTP delivery.
 */
const initiateSignup = async (payload) => {
  const { name, email, phone, password } = payload || {};

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof phone !== "string" ||
    typeof password !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !phone.trim() ||
    !password
  ) {
    throw new ServiceError(400, "Please fill all fields");
  }

  await otpService.sendOtp(payload);
};

/**
 * Authenticates a customer with email & password.
 */
const loginCustomer = async ({ email, password }) => {
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    throw new ServiceError(400, "Enter email and password");
  }

  if (!EMAIL_REGEX.test(email.trim())) {
    throw new ServiceError(400, "Enter a valid Email address");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  await assertNotLocked(user, normalizedEmail, "user");

  if (!user) {
    await recordFailedAttempt(null, normalizedEmail, "Invalid email or password", "user");
  }

  if (!user.password) {
    throw new ServiceError(
      400,
      "This account uses Google Sign-In. Please continue with Google."
    );
  }

  const passwordMatch = await bcrypt.compare(password, user.password);
  if (!passwordMatch) {
    await recordFailedAttempt(user, normalizedEmail, "Invalid email or password", "user");
  }

  await clearFailedAttempts(user, normalizedEmail, "user");

  const token = signUserToken(user);

  return {
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      profileImage: user.profileImage || "",
    },
  };
};

/**
 * Generates a password reset token and emails the reset link if account exists.
 */
const requestPasswordReset = async ({ email }) => {
  if (typeof email !== "string" || !email.trim()) {
    throw new ServiceError(400, "Please enter your email");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    return {
      sent: false,
      message: "If the account exists, a reset link will be sent.",
    };
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  const resetLink = `${process.env.FRONTEND_URL}/resetpassword?token=${resetToken}&email=${encodeURIComponent(
    normalizedEmail
  )}`;

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: normalizedEmail,
      subject: "Password Reset Request",
      html: `
        <h2>Password Reset</h2>

        <p>You requested to reset your password.</p>

        <p>Click below to create a new password:</p>

        <a href="${resetLink}">
          Reset Password
        </a>

        <p>This link expires in 15 minutes.</p>

        <p>If you did not request this, ignore this email.</p>
      `,
    });
  } catch (emailError) {
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();
    logger.error({ err: emailError }, "Password reset email failed");
    throw new ServiceError(500, "Unable to send reset email");
  }

  return {
    sent: true,
    message: "Reset email sent",
  };
};

/**
 * Validates reset token and updates customer password.
 */
const resetPassword = async ({ email, token, newPassword }) => {
  if (
    typeof email !== "string" ||
    typeof token !== "string" ||
    typeof newPassword !== "string" ||
    !email.trim() ||
    !token ||
    !newPassword
  ) {
    throw new ServiceError(400, "All fields are required");
  }

  const passwordError = validatePassword(newPassword);
  if (passwordError) {
    throw new ServiceError(400, passwordError);
  }

  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    email: email.trim().toLowerCase(),
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  });

  if (!user) {
    throw new ServiceError(400, "Invalid or expired reset link");
  }

  user.password = await bcrypt.hash(newPassword, 10);
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  await user.save();
};

/**
 * Loads sanitized profile details for the authenticated user.
 */
const getUserProfile = async (userId) => {
  const user = await User.findById(userId).select("-password");
  if (!user) {
    throw new ServiceError(404, "User not found");
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    profileImage: user.profileImage || "",
  };
};

/**
 * Uploads a cropped customer profile photo to AWS S3 and updates User.profileImage.
 */
const uploadProfilePhoto = async (userId, file) => {
  if (!file || !file.buffer) {
    throw new ServiceError(400, "Please select an image file to upload");
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new ServiceError(404, "User not found");
  }

  const imageUrl = await uploadImageBuffer(file.buffer, "rhythm/profiles", {
    mimetype: file.mimetype,
    originalname: file.originalname,
  });

  user.profileImage = imageUrl;
  await user.save();

  return {
    imageUrl,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      profileImage: user.profileImage || "",
    },
  };
};

/**
 * Updates profile fields (name, email, phone, S3 avatar) for the authenticated user.
 */
const updateUserProfile = async (userId, { name, email, phone, profileImage }) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ServiceError(404, "User not found");
  }

  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim()) {
      throw new ServiceError(400, "Name is required");
    }
    user.name = name.trim();
  }

  if (email !== undefined) {
    if (typeof email !== "string" || !email.trim()) {
      throw new ServiceError(400, "Email is required");
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      throw new ServiceError(400, "Enter a valid email address");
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
    if (typeof phone !== "string") {
      throw new ServiceError(400, "Invalid phone number");
    }

    const trimmedPhone = phone.trim();
    if (!trimmedPhone && user.authProvider === "google") {
      user.phone = "";
    } else if (!trimmedPhone) {
      throw new ServiceError(400, "Invalid phone number");
    } else {
      user.phone = trimmedPhone;
    }
  }

  if (profileImage !== undefined) {
    if (typeof profileImage !== "string") {
      throw new ServiceError(400, "Invalid profile image URL");
    }

    if (profileImage === "") {
      user.profileImage = "";
    } else {
      let imageUrl;
      try {
        imageUrl = new URL(profileImage);
      } catch {
        throw new ServiceError(400, "Invalid image URL");
      }

      if (!isValidS3ImageUrl(profileImage) && profileImage !== user.profileImage) {
        throw new ServiceError(400, "Please upload a valid AWS S3 image");
      }

      user.profileImage = imageUrl.href;
    }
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
    profileImage: user.profileImage || "",
  };
};

/**
 * Returns Google OAuth client configuration status.
 */
const getGoogleAuthConfig = () => {
  const clientId =
    process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || "";

  return {
    configured: Boolean(clientId),
    clientId,
  };
};

/**
 * Verifies a Google ID token credential, finds/creates the customer account, and signs a JWT.
 */
const authenticateWithGoogle = async ({ credential }) => {
  const clientId =
    process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || "";

  if (!clientId) {
    throw new ServiceError(
      503,
      "Google authentication is not configured on the server (GOOGLE_CLIENT_ID missing in backend/.env)."
    );
  }

  if (typeof credential !== "string" || !credential.trim()) {
    throw new ServiceError(400, "Google credential token is required");
  }

  if (!process.env.JWT_SECRET) {
    logger.error("JWT_SECRET is missing from backend environment");
    throw new ServiceError(500, "Server authentication configuration error");
  }

  const googleClient = new OAuth2Client(clientId);
  let payload = null;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential.trim(),
      audience: clientId,
    });
    payload = ticket.getPayload();
  } catch (verifyErr) {
    logger.warn({ errMessage: verifyErr.message }, "Google token verification failed");
    throw new ServiceError(401, "Invalid or expired Google credential");
  }

  if (!payload || !payload.email || !payload.email_verified || !payload.sub) {
    throw new ServiceError(400, "Google account email must be verified");
  }

  const normalizedEmail = payload.email.trim().toLowerCase();
  const googleName =
    typeof payload.name === "string" && payload.name.trim()
      ? payload.name.trim()
      : normalizedEmail.split("@")[0];
  const googlePicture =
    typeof payload.picture === "string" ? payload.picture.trim() : "";

  let user = await User.findOne({
    $or: [{ googleId: payload.sub }, { email: normalizedEmail }],
  });

  await assertNotLocked(user, normalizedEmail, "user");

  if (user) {
    let dirty = false;
    if (!user.googleId) {
      user.googleId = payload.sub;
      dirty = true;
    }
    if (!user.isVerified) {
      user.isVerified = true;
      dirty = true;
    }
    if (!user.profileImage && googlePicture) {
      user.profileImage = googlePicture;
      dirty = true;
    }
    if (dirty) {
      await user.save();
    }
  } else {
    user = await User.create({
      name: googleName,
      email: normalizedEmail,
      phone: "",
      password: null,
      googleId: payload.sub,
      authProvider: "google",
      profileImage: googlePicture,
      isVerified: true,
      role: "user",
    });
  }

  await Otp.deleteMany({ email: normalizedEmail }).catch(() => {});
  await clearFailedAttempts(user, normalizedEmail, "user");

  const token = signUserToken(user);

  return {
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone || "",
      role: user.role,
      profileImage: user.profileImage || "",
    },
  };
};

export {
  initiateSignup,
  loginCustomer,
  requestPasswordReset,
  resetPassword,
  getUserProfile,
  updateUserProfile,
  uploadProfilePhoto,
  getGoogleAuthConfig,
  authenticateWithGoogle,
};
export default {
  initiateSignup,
  loginCustomer,
  requestPasswordReset,
  resetPassword,
  getUserProfile,
  updateUserProfile,
  uploadProfilePhoto,
  getGoogleAuthConfig,
  authenticateWithGoogle,
};
