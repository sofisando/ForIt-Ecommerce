import { describe, expect, test } from "vitest";
import { z } from "zod";
import {
  addItemToCartSchema,
  applyCouponSchema,
  createDiscountSchema,
  createProductSchema,
  createUserSchema,
  getBestSellersQuerySchema,
  getDiscountsQuerySchema,
  getOrdersQuerySchema,
  getProductsQuerySchema,
  paginationQuerySchema,
  removeCartItemParamSchema,
  updateCartItemSchema,
  updateDiscountSchema,
  updateOrderStateSchema,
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

  test("validates best sellers limit", () => {
    expect(getBestSellersQuerySchema.parse({})).toEqual({ limit: 8 });
    expect(getBestSellersQuerySchema.parse({ limit: "5" })).toEqual({
      limit: 5,
    });
    expect(getBestSellersQuerySchema.safeParse({ limit: "0" }).success).toBe(
      false,
    );
    expect(getBestSellersQuerySchema.safeParse({ limit: "21" }).success).toBe(
      false,
    );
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

  test("validates cart update/remove and product stock", () => {
    expect(
      updateCartItemSchema.safeParse({ productId: "p1", quantity: 3 }).success,
    ).toBe(true);
    expect(
      updateCartItemSchema.safeParse({ productId: "p1", quantity: -1 }).success,
    ).toBe(false);
    expect(
      removeCartItemParamSchema.safeParse({ productId: "p1" }).success,
    ).toBe(true);
    expect(
      removeCartItemParamSchema.safeParse({ productId: "" }).success,
    ).toBe(false);

    const base = {
      name: "Producto",
      description: "",
      imageUrl: "",
      price: 10,
      categoryId: "cat-1",
    };
    expect(createProductSchema.safeParse({ ...base, stock: 0 }).success).toBe(
      true,
    );
    expect(createProductSchema.safeParse({ ...base, stock: 4 }).success).toBe(
      true,
    );
    expect(createProductSchema.safeParse({ ...base, stock: -1 }).success).toBe(
      false,
    );
    expect(createProductSchema.safeParse({ ...base, stock: 1.5 }).success).toBe(
      false,
    );
  });

  test("validates order query and state updates", () => {
    expect(getOrdersQuerySchema.parse({ state: "PENDING" }).state).toBe(
      "PENDING",
    );
    expect(getOrdersQuerySchema.safeParse({ state: "ACEPTED" }).success).toBe(
      false,
    );
    expect(
      updateOrderStateSchema.safeParse({ state: "DELIVERED" }).success,
    ).toBe(true);
    expect(updateOrderStateSchema.safeParse({ state: "nope" }).success).toBe(
      false,
    );
  });
});

describe("discount and coupon validation", () => {
  const baseDiscount = {
    name: "Promo",
    type: "PERCENTAGE",
    value: 10,
    code: "promo10",
    active: true,
    dateFrom: "2026-01-01T00:00:00.000Z",
    dateTo: "2027-01-01T00:00:00.000Z",
    productsApplied: [],
    categoriesApplied: [],
  };

  test("parses discounts, uppercases codes, and defaults optional fields", () => {
    const parsed = createDiscountSchema.parse(baseDiscount);

    expect(parsed.code).toBe("PROMO10");
    expect(parsed.dateFrom).toBeInstanceOf(Date);
    expect(createDiscountSchema.parse({ ...baseDiscount, code: "" }).code).toBe(
      null,
    );
    expect(createDiscountSchema.safeParse({ ...baseDiscount, code: "a" }).success).toBe(
      false,
    );
  });

  test("rejects invalid percentages, decimals and date ranges", () => {
    expect(
      createDiscountSchema.safeParse({
        ...baseDiscount,
        type: "PERCENTAGE",
        value: 101,
      }).success,
    ).toBe(false);
    expect(
      createDiscountSchema.safeParse({ ...baseDiscount, value: 10.555 }).success,
    ).toBe(false);
    expect(
      createDiscountSchema.safeParse({
        ...baseDiscount,
        dateFrom: "2027-02-01T00:00:00.000Z",
      }).success,
    ).toBe(false);
    expect(
      createDiscountSchema.safeParse({ ...baseDiscount, type: "OTHER" }).success,
    ).toBe(false);
  });

  test("validates update payloads and query filters", () => {
    expect(updateDiscountSchema.safeParse({}).success).toBe(false);
    expect(updateDiscountSchema.safeParse({ active: false }).success).toBe(true);
    expect(getDiscountsQuerySchema.parse({ kind: "coupon" }).kind).toBe(
      "coupon",
    );
    expect(
      getDiscountsQuerySchema.safeParse({ kind: "invalid" }).success,
    ).toBe(false);
  });

  test("normalizes coupon codes when applying to cart", () => {
    expect(applyCouponSchema.parse({ code: " promo10 " }).code).toBe("PROMO10");
    expect(applyCouponSchema.safeParse({ code: "   " }).success).toBe(false);
  });
});

test("zod error paths include the field name", () => {
  const error = z.object({ price: z.number().positive() }).safeParse({
    price: -1,
  }).error;

  expect(error?.issues[0]?.path).toEqual(["price"]);
});
