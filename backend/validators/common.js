import mongoose from "mongoose";
import { z } from "zod";

export const objectIdSchema = (label = "ID") =>
  z
    .string({ error: `Invalid ${label}` })
    .trim()
    .refine((val) => mongoose.Types.ObjectId.isValid(val), {
      message: `Invalid ${label}`,
    });

export const emailSchema = z
  .string({ error: "Email is required" })
  .trim()
  .min(1, "Email is required")
  .email("Enter a valid Email address")
  .transform((val) => val.toLowerCase());

export const strongPasswordSchema = z
  .string({ error: "Password is required" })
  .min(6, "Password must contain at least 6 characters")
  .refine((val) => /[A-Z]/.test(val), {
    message: "Password must contain at least one uppercase letter",
  })
  .refine(
    (val) => {
      const specialCharacters = '!@#$%^&*(),.?":{}|<>_-+=\\[]/~;';
      return [...val].some((char) => specialCharacters.includes(char));
    },
    { message: "Password must contain at least one special character" }
  );

export const indianPhoneSchema = z
  .string({ error: "Phone number is required" })
  .trim()
  .regex(/^[6-9]\d{9}$/, "Enter valid phone Number");

export const nonEmptyString = (message) =>
  z.string({ error: message }).trim().min(1, message);
