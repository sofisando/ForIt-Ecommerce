import { z } from "zod";
import {
  idParamSchema,
  paginationQuerySchema,
  searchQuerySchema,
} from "./common.schema.js";

const optionalNonNegativeNumber = z.preprocess(
  (value) => (value === "" || value === undefined || value === null ? undefined : value),
  z.coerce.number().finite().nonnegative().optional(),
);

export const getProductsQuerySchema = paginationQuerySchema
  .extend({
    search: searchQuerySchema,
    categoryId: z.string().trim().min(1).optional(),
    minPrice: optionalNonNegativeNumber,
    maxPrice: optionalNonNegativeNumber,
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    {
      message: "minPrice must be less than or equal to maxPrice",
      path: ["maxPrice"],
    },
  );

export const productIdParamSchema = idParamSchema;

const imageUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (value) => value === "" || URL.canParse(value),
    "imageUrl must be a valid URL",
  );

const priceSchema = z
  .number()
  .finite()
  .positive("price must be greater than zero")
  .refine(
    (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-8,
    "price can have at most 2 decimal places",
  );

export const createProductSchema = z.object({
  name: z.string().trim().min(1, "name is required").max(120),
  description: z.string().max(2000),
  imageUrl: imageUrlSchema,
  price: priceSchema,
  stock: z
    .number()
    .int("stock must be an integer")
    .nonnegative("stock cannot be negative")
    .optional(),
  categoryId: z.string().trim().min(1, "categoryId is required"),
});

export const updateProductSchema = createProductSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const deleteProductParamSchema = idParamSchema;
export const getProductByIdParamSchema = idParamSchema;
