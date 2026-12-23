import { z } from "zod";
import {
  idParamSchema,
  paginationQuerySchema,
  searchQuerySchema,
} from "./common.schema.js";

const discountTypeSchema = z.enum(["PERCENTAGE", "FIXED_AMOUNT"], {
  message: "Invalid discount type",
});

const couponCodeSchema = z.preprocess(
  (value) => {
    if (value === undefined || value === null) return value;
    if (typeof value === "string") {
      const trimmed = value.trim();
      return trimmed === "" ? null : trimmed.toUpperCase();
    }
    return value;
  },
  z
    .string()
    .regex(
      /^[A-Z0-9][A-Z0-9_-]{2,29}$/,
      "code must be 3 to 30 characters using letters, numbers, - or _",
    )
    .nullable()
    .optional(),
);

const valueSchema = z
  .number()
  .finite("value must be a finite number")
  .positive("value must be greater than zero")
  .refine(
    (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-8,
    "value can have at most 2 decimal places",
  );

const dateSchema = z.coerce.date();

const scopeProductIdsSchema = z.array(z.string().trim().min(1));
const scopeCategoryIdsSchema = z.array(z.string().trim().min(1));

const discountFields = {
  name: z.string().trim().min(1, "name is required").max(120),
  type: discountTypeSchema,
  value: valueSchema,
  code: couponCodeSchema,
  active: z.boolean(),
  dateFrom: dateSchema,
  dateTo: dateSchema,
  productsApplied: scopeProductIdsSchema,
  categoriesApplied: scopeCategoryIdsSchema,
};

export const createDiscountSchema = z
  .object({
    ...discountFields,
    active: z.boolean().optional().default(true),
    productsApplied: scopeProductIdsSchema.optional().default([]),
    categoriesApplied: scopeCategoryIdsSchema.optional().default([]),
  })
  .refine(
    (data) => data.type !== "PERCENTAGE" || data.value <= 100,
    {
      message: "Percentage discount cannot exceed 100%",
      path: ["value"],
    },
  )
  .refine(
    (data) => data.dateFrom.getTime() < data.dateTo.getTime(),
    {
      message: "dateFrom must be before dateTo",
      path: ["dateTo"],
    },
  );

export const updateDiscountSchema = z
  .object(discountFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  })
  .refine(
    (data) =>
      !(
        data.type === "PERCENTAGE" &&
        data.value !== undefined &&
        data.value > 100
      ),
    {
      message: "Percentage discount cannot exceed 100%",
      path: ["value"],
    },
  )
  .refine(
    (data) =>
      !(
        data.dateFrom &&
        data.dateTo &&
        data.dateFrom.getTime() >= data.dateTo.getTime()
      ),
    {
      message: "dateFrom must be before dateTo",
      path: ["dateTo"],
    },
  );

export const getDiscountsQuerySchema = paginationQuerySchema.extend({
  search: searchQuerySchema,
  kind: z.enum(["offer", "coupon"], { message: "Invalid discount kind" }).optional(),
});

export const publicDiscountsQuerySchema = paginationQuerySchema;
export const discountIdParamSchema = idParamSchema;
