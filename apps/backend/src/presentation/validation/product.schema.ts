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

export const getBestSellersQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int("limit must be an integer")
    .min(1, "limit must be greater than or equal to 1")
    .max(20, "limit must be less than or equal to 20")
    .default(8),
});

export const productIdParamSchema = idParamSchema;

const imageUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (value) => value === "" || URL.canParse(value),
    "imageUrl must be a valid URL",
  );

const imagePublicIdSchema = z.string().trim().min(1).max(512);

const priceSchema = z
  .number()
  .finite()
  .positive("price must be greater than zero")
  .refine(
    (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-8,
    "price can have at most 2 decimal places",
  );

const nameSchema = z.string().trim().min(1, "name is required").max(120);
const descriptionSchema = z.string().max(2000);
const stockSchema = z
  .number()
  .int("stock must be an integer")
  .nonnegative("stock cannot be negative");
const categoryIdSchema = z.string().trim().min(1, "categoryId is required");

const variantFields = {
  name: z.string().trim().min(1, "Variant name is required").max(80),
  price: priceSchema.nullable().optional(),
  stock: stockSchema,
  imageUrl: imageUrlSchema.nullable().optional(),
  imagePublicId: imagePublicIdSchema.nullable().optional(),
};

const createVariantSchema = z.object(variantFields);
const updateVariantSchema = z.object({
  id: z.string().trim().min(1).optional(),
  ...variantFields,
});

function validateUniqueVariantNames(
  variants: { name: string }[],
  ctx: z.RefinementCtx,
) {
  const seen = new Map<string, number>();

  variants.forEach((variant, index) => {
    const normalized = variant.name.trim().toLowerCase();
    const previousIndex = seen.get(normalized);

    if (previousIndex !== undefined) {
      ctx.addIssue({
        code: "custom",
        message: "Variant names must be unique",
        path: [index, "name"],
      });
      return;
    }

    seen.set(normalized, index);
  });
}

export const createProductSchema = z.object({
  name: nameSchema,
  description: descriptionSchema,
  imageUrl: imageUrlSchema,
  imagePublicId: imagePublicIdSchema.nullable().optional(),
  price: priceSchema,
  stock: stockSchema.optional(),
  categoryId: categoryIdSchema,
  variants: z
    .array(createVariantSchema)
    .max(50, "At most 50 variants are allowed")
    .superRefine(validateUniqueVariantNames)
    .optional(),
});

export const updateProductSchema = z
  .object({
    name: nameSchema.optional(),
    description: descriptionSchema.optional(),
    imageUrl: imageUrlSchema.optional(),
    imagePublicId: imagePublicIdSchema.nullable().optional(),
    price: priceSchema.optional(),
    stock: stockSchema.optional(),
    categoryId: categoryIdSchema.optional(),
    variants: z
      .array(updateVariantSchema)
      .max(50, "At most 50 variants are allowed")
      .superRefine(validateUniqueVariantNames)
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const deleteProductParamSchema = idParamSchema;
export const getProductByIdParamSchema = idParamSchema;
