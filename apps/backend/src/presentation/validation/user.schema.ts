import { z } from "zod";
import {
  dniSchema,
  emailSchema,
  idParamSchema,
  paginationQuerySchema,
  passwordSchema,
  searchQuerySchema,
} from "./common.schema.js";

export const createUserSchema = z.object({
  name: z.string().trim().min(1, "name is required").max(100),
  DNI: dniSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const loginUserSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "password is required").max(72),
});

export const updateUserSchema = z
  .object({
    name: z.string().trim().min(1, "name is required").max(100).optional(),
    DNI: dniSchema.optional(),
    email: emailSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "currentPassword is required"),
  newPassword: passwordSchema,
});

export const getUsersQuerySchema = paginationQuerySchema.extend({
  search: searchQuerySchema,
});

export const userIdParamSchema = idParamSchema;
