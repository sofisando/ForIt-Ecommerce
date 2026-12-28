import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import {
  CartAlreadyExistsError,
  CartEmptyError,
  CartItemNotFoundError,
  CartNotFoundError,
  CategoryAlreadyExistsError,
  CategoryNotFoundError,
  DiscountAlreadyExistsError,
  DiscountNotFoundError,
  ImageDeleteError,
  ImageStorageNotConfiguredError,
  ImageUploadError,
  IncorrectPasswordError,
  InsufficientStockError,
  InvalidCouponError,
  InvalidDiscountError,
  InvalidImageError,
  InvalidOrderStateError,
  InvalidVariantError,
  OrderNotFoundError,
  PasswordReuseError,
  ProductNotFoundError,
  UnauthorizedError,
  UserAlreadyExistsError,
  UserNotFoundError,
  VariantNotFoundError,
} from "@forit/domain";

export interface MappedError {
  status: number;
  message: string;
}

export function mapDomainError(error: unknown): MappedError | null {
  if (error instanceof UserNotFoundError) {
    return { status: 404, message: "User not found" };
  }
  if (error instanceof ProductNotFoundError) {
    return { status: 404, message: "Product not found" };
  }
  if (error instanceof VariantNotFoundError) {
    return { status: 404, message: "Variant not found" };
  }
  if (error instanceof CategoryNotFoundError) {
    return { status: 404, message: "Category not found" };
  }
  if (error instanceof CartNotFoundError) {
    return { status: 404, message: "Cart not found" };
  }
  if (error instanceof CartItemNotFoundError) {
    return { status: 404, message: "Product not in cart" };
  }
  if (error instanceof OrderNotFoundError) {
    return { status: 404, message: "Order not found" };
  }
  if (error instanceof DiscountNotFoundError) {
    return { status: 404, message: "Discount not found" };
  }

  if (error instanceof CartEmptyError) {
    return { status: 400, message: "Cart is empty" };
  }
  if (error instanceof InvalidOrderStateError) {
    return { status: 400, message: "Invalid order state transition" };
  }
  if (error instanceof InvalidVariantError) {
    return { status: 400, message: error.message };
  }
  if (error instanceof InvalidDiscountError) {
    return { status: 400, message: error.message };
  }
  if (error instanceof InvalidCouponError) {
    return { status: 400, message: "Invalid or expired coupon" };
  }
  if (error instanceof InvalidImageError) {
    return { status: 400, message: error.message };
  }
  if (error instanceof ImageUploadError) {
    return { status: 502, message: "Image upload failed" };
  }
  if (error instanceof ImageDeleteError) {
    return { status: 502, message: "Image deletion failed" };
  }
  if (error instanceof ImageStorageNotConfiguredError) {
    return { status: 503, message: "Image storage is not configured" };
  }

  if (error instanceof UserAlreadyExistsError) {
    return { status: 409, message: "User already exists" };
  }
  if (error instanceof CategoryAlreadyExistsError) {
    return { status: 409, message: "Category already exists" };
  }
  if (error instanceof CartAlreadyExistsError) {
    return { status: 409, message: "Cart already exists" };
  }
  if (error instanceof DiscountAlreadyExistsError) {
    return { status: 409, message: "Discount code already exists" };
  }
  if (error instanceof InsufficientStockError) {
    return { status: 409, message: "Insufficient stock" };
  }

  if (error instanceof IncorrectPasswordError) {
    return { status: 401, message: "Incorrect password" };
  }
  if (error instanceof PasswordReuseError) {
    return { status: 400, message: "New password must be different from current password" };
  }

  // Los casos de uso usan UnauthorizedError para permisos por rol.
  if (error instanceof UnauthorizedError) {
    return { status: 403, message: "Forbidden" };
  }

  return null;
}

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      message: "Validation error",
      errors: error.issues.map((issue) => ({
        field: issue.path.map(String).join(".") || "body",
        message: issue.message,
      })),
    });
    return;
  }

  if (error instanceof SyntaxError && "body" in error) {
    res.status(400).json({ message: "Invalid JSON body" });
    return;
  }

  const mapped = mapDomainError(error);

  if (mapped) {
    if (mapped.status >= 500) {
      console.error(error);
    }
    res.status(mapped.status).json({ message: mapped.message });
    return;
  }

  console.error(error);
  res.status(500).json({ message: "Internal server error" });
};
