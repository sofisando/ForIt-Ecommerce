import { z } from "zod";
import { paginationQuerySchema } from "./common.schema.js";

export const getCartsQuerySchema = paginationQuerySchema;

const productIdSchema = z.string().trim().min(1, "productId is required");

const quantitySchema = z
  .number()
  .int("quantity must be an integer")
  .positive("quantity must be greater than zero");

export const addItemToCartSchema = z.object({
  productId: productIdSchema,
  quantity: quantitySchema,
});

export const updateCartItemSchema = z.object({
  productId: productIdSchema,
  quantity: quantitySchema,
});

export const removeCartItemParamSchema = z.object({
  productId: productIdSchema,
});

export const applyCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "code is required")
    .max(40)
    .transform((value) => value.toUpperCase()),
});
