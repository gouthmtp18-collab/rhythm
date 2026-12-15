import { z } from "zod";
import {
  emailSchema,
  indianPhoneSchema,
  nonEmptyString,
  strongPasswordSchema,
} from "./common.js";

export const signupBodySchema = z.object({
  name: nonEmptyString("Please fill all fields").regex(
    /^[A-Za-z\s]+$/,
    "Pls enter valid Name"
  ),
  email: emailSchema,
  phone: indianPhoneSchema,
  password: strongPasswordSchema,
});

export const loginBodySchema = z.object({
  email: emailSchema,
  password: z
    .string({ error: "Enter email and password" })
    .min(1, "Enter email and password"),
});

export const googleAuthBodySchema = z.object({
  credential: nonEmptyString("Google credential token is required"),
});

export const forgotPasswordBodySchema = z.object({
  email: emailSchema,
});

export const resetPasswordBodySchema = z.object({
  email: emailSchema,
  token: nonEmptyString("All fields are required"),
  newPassword: strongPasswordSchema,
});

export const updateProfileBodySchema = z.object({
  name: nonEmptyString("Name is required").optional(),
  email: emailSchema.optional(),
  phone: z.string({ error: "Invalid phone number" }).optional(),
  profileImage: z.string({ error: "Invalid profile image URL" }).optional(),
});
