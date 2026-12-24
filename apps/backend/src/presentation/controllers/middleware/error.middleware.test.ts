import {
  CartAlreadyExistsError,
  CartEmptyError,
  CartItemNotFoundError,
  CartNotFoundError,
  CategoryAlreadyExistsError,
  CategoryNotFoundError,
  DiscountAlreadyExistsError,
  DiscountNotFoundError,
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
import type { Request, Response } from "express";
import { describe, expect, test, vi } from "vitest";
import { z } from "zod";
import { errorHandler, mapDomainError } from "./error.middleware.js";

describe("mapDomainError", () => {
  test("maps not found errors to 404", () => {
    expect(mapDomainError(new UserNotFoundError())).toEqual({ status: 404, message: "User not found" });
    expect(mapDomainError(new ProductNotFoundError())).toEqual({ status: 404, message: "Product not found" });
    expect(mapDomainError(new CategoryNotFoundError())).toEqual({ status: 404, message: "Category not found" });
    expect(mapDomainError(new CartNotFoundError())).toEqual({ status: 404, message: "Cart not found" });
    expect(mapDomainError(new CartItemNotFoundError())).toEqual({ status: 404, message: "Product not in cart" });
    expect(mapDomainError(new OrderNotFoundError())).toEqual({ status: 404, message: "Order not found" });
    expect(mapDomainError(new DiscountNotFoundError())).toEqual({ status: 404, message: "Discount not found" });
    expect(mapDomainError(new VariantNotFoundError())).toEqual({ status: 404, message: "Variant not found" });
  });

  test("maps already exists errors to 409", () => {
    expect(mapDomainError(new UserAlreadyExistsError())).toEqual({ status: 409, message: "User already exists" });
    expect(mapDomainError(new CategoryAlreadyExistsError())).toEqual({ status: 409, message: "Category already exists" });
    expect(mapDomainError(new CartAlreadyExistsError())).toEqual({ status: 409, message: "Cart already exists" });
    expect(mapDomainError(new InsufficientStockError())).toEqual({ status: 409, message: "Insufficient stock" });
    expect(mapDomainError(new DiscountAlreadyExistsError())).toEqual({
      status: 409,
      message: "Discount code already exists",
    });
  });

  test("maps cart and order business errors to 400", () => {
    expect(mapDomainError(new CartEmptyError())).toEqual({ status: 400, message: "Cart is empty" });
    expect(mapDomainError(new InvalidOrderStateError())).toEqual({
      status: 400,
      message: "Invalid order state transition",
    });
    expect(mapDomainError(new InvalidDiscountError("Invalid value"))).toEqual({
      status: 400,
      message: "Invalid value",
    });
    expect(mapDomainError(new InvalidCouponError())).toEqual({
      status: 400,
      message: "Invalid or expired coupon",
    });
    expect(mapDomainError(new InvalidImageError("Image is required"))).toEqual({
      status: 400,
      message: "Image is required",
    });
    expect(mapDomainError(new InvalidVariantError("Variant selection is required"))).toEqual({
      status: 400,
      message: "Variant selection is required",
    });
  });

  test("maps image storage errors", () => {
    expect(mapDomainError(new ImageUploadError("cloudinary failed"))).toEqual({
      status: 502,
      message: "Image upload failed",
    });
    expect(mapDomainError(new ImageStorageNotConfiguredError())).toEqual({
      status: 503,
      message: "Image storage is not configured",
    });
  });

  test("maps password errors", () => {
    expect(mapDomainError(new IncorrectPasswordError())).toEqual({ status: 401, message: "Incorrect password" });
    expect(mapDomainError(new PasswordReuseError())).toEqual({
      status: 400,
      message: "New password must be different from current password",
    });
  });

  test("maps authorization errors to 403", () => {
    expect(mapDomainError(new UnauthorizedError())).toEqual({ status: 403, message: "Forbidden" });
  });

  test("returns null for unknown errors", () => {
    expect(mapDomainError(new Error("boom"))).toBeNull();
  });
});

describe("errorHandler", () => {
  test("maps ZodError to 400 with field errors", () => {
    const validationError = z
      .object({ price: z.number().positive("price must be greater than zero") })
      .safeParse({ price: -1 }).error!;

    const res = {
      headersSent: false,
      statusCode: 0,
      body: undefined as unknown,
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(payload: unknown) {
        this.body = payload;
        return this;
      },
    };
    const next = vi.fn();

    errorHandler(
      validationError,
      {} as Request,
      res as unknown as Response,
      next,
    );

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({
      message: "Validation error",
      errors: [
        {
          field: "price",
          message: "price must be greater than zero",
        },
      ],
    });
    expect(next).not.toHaveBeenCalled();
  });

  test("delegates to next when headers were already sent", () => {
    const error = new Error("late error");
    const res = { headersSent: true };
    const next = vi.fn();

    errorHandler(error, {} as Request, res as unknown as Response, next);

    expect(next).toHaveBeenCalledWith(error);
  });
});
