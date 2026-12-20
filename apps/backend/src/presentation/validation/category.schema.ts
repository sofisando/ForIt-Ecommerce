import { z } from "zod";
import {
  idParamSchema,
  paginationQuerySchema,
  searchQuerySchema,
} from "./common.schema.js";

export const getCategoriesQuerySchema = paginationQuerySchema.extend({
  search: searchQuerySchema,
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, "name is required").max(100),
});

export const updateCategorySchema = createCategorySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const categoryIdParamSchema = idParamSchema;
