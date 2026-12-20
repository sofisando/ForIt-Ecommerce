import { describe, expect, test } from "vitest";
import { z } from "zod";
import {
  addItemToCartSchema,
  createProductSchema,
  createUserSchema,
  getProductsQuerySchema,
  paginationQuerySchema,
  updateUserSchema,
} from "./index.js";

describe("pagination validation", () => {
  test("uses default page and limit", () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
  });

  test("coerces query strings to numbers", () => {
    expect(paginationQuerySchema.parse({ page: "2", limit: "50" })).toEqual({
      page: 2,
      limit: 50,
    });
  });

  test("rejects invalid page and limit values", () => {
    expect(paginationQuerySchema.safeParse({ page: "0" }).success).toBe(false);
    expect(paginationQuerySchema.safeParse({ limit: "101" }).success).toBe(false);
    expect(paginationQuerySchema.safeParse({ page: "abc" }).success).toBe(false);
    expect(paginationQuerySchema.safeParse({ limit: "2.5" }).success).toBe(false);
  });
});

describe("product validation", () => {
  test("parses product filters and validates price range", () => {
    const dto = getProductsQuerySchema.parse({
      search: " notebook ",
      minPrice: "100",
      maxPrice: "500",
    });

    expect(dto).toEqual({
      page: 1,
      limit: 20,
      search: "notebook",
      minPrice: 100,
      maxPrice: 500,
    });

    expect(
      getProductsQuerySchema.safeParse({ minPrice: "500", maxPrice: "100" })
        .success,
    ).toBe(false);
  });

  test("accepts empty imageUrl and rejects invalid prices", () => {
    const baseProduct = {
      name: "Producto",
      description: "Descripción",
      imageUrl: "",
      price: 10.5,
      categoryId: "category-1",
    };

    expect(createProductSchema.safeParse(baseProduct).success).toBe(true);
    expect(
      createProductSchema.safeParse({ ...baseProduct, price: 10.55 }).success,
    ).toBe(true);
    expect(
      createProductSchema.safeParse({ ...baseProduct, price: 19.99 }).success,
    ).toBe(true);
    expect(
      createProductSchema.safeParse({ ...baseProduct, price: 0 }).success,
    ).toBe(false);
    expect(
      createProductSchema.safeParse({ ...baseProduct, price: 10.555 }).success,
    ).toBe(false);
    expect(
      createProductSchema.safeParse({ ...baseProduct, imageUrl: "not-a-url" })
        .success,
    ).toBe(false);
  });
});

describe("user and cart validation", () => {
  test("validates user registration", () => {
    expect(
      createUserSchema.safeParse({
        name: "Ana",
        DNI: "12345678",
        email: "ana@example.com",
        password: "password123",
      }).success,
    ).toBe(true);

    expect(
      createUserSchema.safeParse({
        name: "Ana",
        DNI: "123",
        email: "not-an-email",
        password: "short",
      }).success,
    ).toBe(false);
  });

  test("rejects empty update payloads", () => {
    expect(updateUserSchema.safeParse({}).success).toBe(false);
    expect(updateUserSchema.safeParse({ name: "Nuevo nombre" }).success).toBe(
      true,
    );
  });

  test("validates add item to cart", () => {
    expect(
      addItemToCartSchema.safeParse({ productId: "p1", quantity: 2 }).success,
    ).toBe(true);
    expect(
      addItemToCartSchema.safeParse({ productId: "p1", quantity: 0 }).success,
    ).toBe(false);
    expect(
      addItemToCartSchema.safeParse({ productId: "p1", quantity: 1.5 }).success,
    ).toBe(false);
  });
});

test("zod error paths include the field name", () => {
  const error = z.object({ price: z.number().positive() }).safeParse({
    price: -1,
  }).error;

  expect(error?.issues[0]?.path).toEqual(["price"]);
});
