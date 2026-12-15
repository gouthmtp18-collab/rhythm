import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import User from "../models/User.js";
import Otp from "../models/Otp.js";
import Order from "../models/Order.js";
import transporter from "../config/email.js";
import { generateOtp, hashOtp, verifyOtp } from "../config/otp.js";
import logger from "../config/logger.js";
import { ServiceError } from "./serviceError.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_REGEX = /^[A-Za-z\s]+$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

const validateSignupPassword = (password) => {
  if (typeof password !== "string" || password.length < 6) {
    return "Password must contain at least 6 characters";
  }

  if (![...password].some((char) => char >= "A" && char <= "Z")) {
    return "Password must contain at least one uppercase letter";
  }

  const specialCharacters = '!@#$%^&*(),.?":{}|<>_-+=\\[]/~;';
  if (![...password].some((char) => specialCharacters.includes(char))) {
    return "Password must contain at least one special character";
  }

  return null;
};

const cleanupOrphanedUserOrThrow = async (existingUser, conflictStatus, conflictMessage) => {
  const hasOrders = await Order.exists({ user: existingUser._id });
  if (
    existingUser.isVerified === false &&
    existingUser.role === "user" &&
    !hasOrders
  ) {
    await User.deleteOne({ _id: existingUser._id });
    return;
  }

  throw new ServiceError(conflictStatus, conflictMessage);
};

/**
 * Creates/updates a pending OTP signup session and emails the verification code.
 */
const sendOtp = async ({ name, email, phone, password }) => {
  if (typeof email !== "string" || !email.trim()) {
    throw new ServiceError(400, "Email is required");
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new ServiceError(400, "Enter a valid Email Address");
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    await cleanupOrphanedUserOrThrow(existingUser, 409, "Email is already registered");
  }

  const isResendOnly =
    name === undefined && phone === undefined && password === undefined;

  const otp = generateOtp();
  const hashedOTP = hashOtp(otp);
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
  let createdOrUpdatedOtpEmail = null;

  try {
    if (isResendOnly) {
      const existingOtp = await Otp.findOne({ email: normalizedEmail });
      if (!existingOtp) {
        throw new ServiceError(404, "Signup session expired. Please sign up again.");
      }

      existingOtp.otp = hashedOTP;
      existingOtp.expiresAt = expiresAt;
      existingOtp.attempts = 0;
      await existingOtp.save();
    } else {
      if (
        typeof name !== "string" ||
        typeof phone !== "string" ||
        typeof password !== "string" ||
        !name.trim() ||
        !phone.trim() ||
        !password
      ) {
        throw new ServiceError(400, "Please fill all fields");
      }

      if (!NAME_REGEX.test(name.trim())) {
        throw new ServiceError(400, "Pls enter valid Name");
      }

      const trimmedPhone = phone.trim();
      if (!PHONE_REGEX.test(trimmedPhone)) {
        throw new ServiceError(400, "Enter valid phone Number");
      }

      const existingNumber = await User.findOne({ phone: trimmedPhone });
      if (existingNumber) {
        await cleanupOrphanedUserOrThrow(
          existingNumber,
          400,
          "Number is already registered"
        );
      }

      const passwordError = validateSignupPassword(password);
      if (passwordError) {
        throw new ServiceError(400, passwordError);
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      await Otp.findOneAndUpdate(
        { email: normalizedEmail },
        {
          name: name.trim(),
          email: normalizedEmail,
          phone: trimmedPhone,
          password: hashedPassword,
          otp: hashedOTP,
          expiresAt,
          attempts: 0,
        },
        {
          upsert: true,
          returnDocument: "after",
          runValidators: true,
        }
      );
      createdOrUpdatedOtpEmail = normalizedEmail;
    }

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: normalizedEmail,
      subject: "OTP Verification",
      html: `
        <h2>OTP Verification</h2>

        <p>Your OTP is:</p>

        <h1>${otp}</h1>

        <p>This OTP expires in 5 minutes.</p>
      `,
    });
  } catch (error) {
    if (createdOrUpdatedOtpEmail && !isResendOnly) {
      await Otp.deleteOne({ email: createdOrUpdatedOtpEmail }).catch(() => {});
    }
    if (error instanceof ServiceError) {
      throw error;
    }
    logger.error({ err: error }, "Send OTP error");
    throw new ServiceError(500, "Failed to send OTP");
  }
};

/**
 * Verifies a 6-digit signup OTP, creates the verified User, and returns an auth token.
 */
const verifyOtpAndCreateUser = async ({ email, otp }) => {
  if (!email || !otp) {
    throw new ServiceError(400, "Email and OTP are required");
  }

  if (!/^\d{6}$/.test(String(otp))) {
    throw new ServiceError(400, "Enter a valid 6-digit OTP");
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const otpRecord = await Otp.findOne({ email: normalizedEmail });

  if (!otpRecord) {
    throw new ServiceError(404, "OTP not found. Please request a new OTP.");
  }

  if (otpRecord.expiresAt.getTime() <= Date.now()) {
    await Otp.deleteOne({ _id: otpRecord._id });
    throw new ServiceError(400, "OTP has expired. Please request a new OTP.");
  }

  if (otpRecord.attempts >= 5) {
    await Otp.deleteOne({ _id: otpRecord._id });
    throw new ServiceError(429, "Too many incorrect attempts. Request a new OTP.");
  }

  const isValid = verifyOtp(String(otp), otpRecord.otp);
  if (!isValid) {
    otpRecord.attempts += 1;
    await otpRecord.save();
    throw new ServiceError(400, "Incorrect OTP");
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    await Otp.deleteOne({ _id: otpRecord._id });
    throw new ServiceError(409, "Email is already registered");
  }

  if (!process.env.JWT_SECRET) {
    logger.error("JWT_SECRET is missing from backend environment");
    throw new ServiceError(500, "Server authentication configuration error");
  }

  const newUser = new User({
    name: otpRecord.name,
    email: otpRecord.email,
    phone: otpRecord.phone,
    password: otpRecord.password,
    isVerified: true,
  });

  await newUser.save();
  await Otp.deleteOne({ _id: otpRecord._id });

  const token = jwt.sign(
    {
      id: newUser._id,
      email: newUser.email,
      role: newUser.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );

  return {
    token,
    user: {
      id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone,
      role: newUser.role,
      profileImage: newUser.profileImage || "",
    },
  };
};

export { sendOtp, verifyOtpAndCreateUser };
export default { sendOtp, verifyOtpAndCreateUser };
