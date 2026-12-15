import { z } from "zod";
import { objectIdSchema } from "./common.js";

export const wishlistProductIdParamSchema = z.object({
  productId: objectIdSchema("product ID"),
});
