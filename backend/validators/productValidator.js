import { z } from "zod";
import { nonEmptyString } from "./common.js";

const parseNonNegativeNumber = (message) =>
  z.preprocess(
    (val) => (val === "" || val === undefined || val === null ? NaN : Number(val)),
    z
      .number({ error: message })
      .refine((n) => Number.isFinite(n) && n >= 0, { message })
  );

const parseOptionalStock = z.preprocess(
  (val) => (val === undefined || val === "" || val === null ? 0 : Number(val)),
  z
    .number({ error: "Price and stock must be valid numbers" })
    .refine((n) => Number.isFinite(n) && n >= 0, {
      message: "Price and stock must be valid numbers",
    })
);

export const createProductBodySchema = z.object({
  name: nonEmptyString("Name, category, and price are required"),
  brand: z.string().trim().optional().default(""),
  category: nonEmptyString("Name, category, and price are required"),
  price: parseNonNegativeNumber("Price and stock must be valid numbers"),
  stock: parseOptionalStock,
  description: z.string().trim().optional().default(""),
});

export const updateProductBodySchema = z.object({
  name: nonEmptyString("Product name cannot be empty").optional(),
  brand: z.string().trim().optional(),
  category: nonEmptyString("Category cannot be empty").optional(),
  description: z.string().trim().optional(),
  price: z
    .preprocess(
      (val) => (val === undefined || val === "" ? undefined : Number(val)),
      z
        .number({ error: "Price must be a valid number" })
        .refine((n) => Number.isFinite(n) && n >= 0, {
          message: "Price must be a valid number",
        })
        .optional()
    )
    .optional(),
  stock: z
    .preprocess(
      (val) => (val === undefined || val === "" ? undefined : Number(val)),
      z
        .number({ error: "Stock must be a valid number" })
        .refine((n) => Number.isFinite(n) && n >= 0, {
          message: "Stock must be a valid number",
        })
        .optional()
    )
    .optional(),
});
