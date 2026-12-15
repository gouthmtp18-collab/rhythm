import { z } from "zod";
import { emailSchema, nonEmptyString, objectIdSchema } from "./common.js";

export const adminLoginBodySchema = z.object({
  email: emailSchema,
  password: nonEmptyString("Email and password are required"),
});

export const customerIdParamSchema = z.object({
  id: objectIdSchema("customer ID"),
});

export const updateCustomerBodySchema = z.object({
  name: nonEmptyString("Name is required").optional(),
  email: emailSchema.optional(),
  phone: nonEmptyString("Phone is required").optional(),
});
