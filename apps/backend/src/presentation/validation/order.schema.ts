import { z } from "zod";
import { idParamSchema, paginationQuerySchema } from "./common.schema.js";

const orderStateSchema = z.enum(
  ["PENDING", "ACCEPTED", "READY", "CANCELED", "DELIVERED"],
  { message: "Invalid order state" },
);

export const getOrdersQuerySchema = paginationQuerySchema.extend({
  state: orderStateSchema.optional(),
});

export const updateOrderStateSchema = z.object({
  state: orderStateSchema,
});

export const orderIdParamSchema = idParamSchema;
