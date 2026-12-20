import { z } from "zod";
import { paginationQuerySchema } from "./common.schema.js";

export const getCartsQuerySchema = paginationQuerySchema;

export const addItemToCartSchema = z.object({
  productId: z.string().trim().min(1, "productId is required"),
  quantity: z
    .number()
    .int("quantity must be an integer")
    .positive("quantity must be greater than zero"),
});
