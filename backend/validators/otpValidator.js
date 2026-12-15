import { z } from "zod";
import {
  emailSchema,
  indianPhoneSchema,
  nonEmptyString,
  strongPasswordSchema,
} from "./common.js";

export const sendOtpBodySchema = z
  .object({
    email: emailSchema,
    name: z.string().optional(),
    phone: z.string().optional(),
    password: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const isResendOnly =
      data.name === undefined &&
      data.phone === undefined &&
      data.password === undefined;

    if (isResendOnly) return;

    const nameRes = nonEmptyString("Please fill all fields")
      .regex(/^[A-Za-z\s]+$/, "Pls enter valid Name")
      .safeParse(data.name);
    if (!nameRes.success) {
      ctx.addIssue({
        code: "custom",
        path: ["name"],
        message: nameRes.error.issues[0]?.message || "Pls enter valid Name",
      });
      return;
    }

    const phoneRes = indianPhoneSchema.safeParse(data.phone);
    if (!phoneRes.success) {
      ctx.addIssue({
        code: "custom",
        path: ["phone"],
        message: phoneRes.error.issues[0]?.message || "Enter valid phone Number",
      });
      return;
    }

    const passRes = strongPasswordSchema.safeParse(data.password);
    if (!passRes.success) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: passRes.error.issues[0]?.message || "Invalid password",
      });
    }
  });

export const verifyOtpBodySchema = z.object({
  email: emailSchema,
  otp: z
    .string({ error: "Email and OTP are required" })
    .trim()
    .min(1, "Email and OTP are required")
    .regex(/^\d{6}$/, "Enter a valid 6-digit OTP"),
});
