import { z } from "zod";
import {
  DEFAULT_LIMIT,
  DEFAULT_PAGE,
  MAX_LIMIT,
} from "@app/DTOs/pagination.dto.js";

export const idParamSchema = z.object({
  id: z.string().trim().min(1, "Id is required"),
});

export const paginationQuerySchema = z.object({
  page: z.coerce
    .number()
    .int("page must be an integer")
    .min(1, "page must be greater than or equal to 1")
    .default(DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int("limit must be an integer")
    .min(1, "limit must be greater than or equal to 1")
    .max(MAX_LIMIT, `limit must be less than or equal to ${MAX_LIMIT}`)
    .default(DEFAULT_LIMIT),
});

export const searchQuerySchema = z.string().trim().max(100).optional();

export const emailSchema = z.string().trim().email("Invalid email");
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters");
export const dniSchema = z
  .string()
  .trim()
  .regex(/^\d{7,8}$/, "DNI must contain 7 or 8 digits");
