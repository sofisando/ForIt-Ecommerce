import { describe, expect, it } from "vitest";
import {
  discountSchema,
  parseDiscountNumber,
  toDateTimeLocal,
} from "./schemas";

const base = {
  name: "Promo",
  code: "",
  type: "PERCENTAGE" as const,
  value: "20",
  active: true,
  dateFrom: "2026-12-01T10:00",
  dateTo: "2027-01-01T10:00",
  productsApplied: [],
  categoriesApplied: [],
};

describe("discount form schema", () => {
  it("accepts automatic offers and coupons, normalizing the code", () => {
    expect(discountSchema.safeParse(base).success).toBe(true);

    const coupon = discountSchema.parse({ ...base, code: " promo10 " });
    expect(coupon.code).toBe("PROMO10");
  });

  it("rejects invalid values, codes, percentages and date ranges", () => {
    expect(parseDiscountNumber("10,5")).toBe(10.5);
    expect(parseDiscountNumber("abc")).toBeNull();

    expect(
      discountSchema.safeParse({ ...base, value: "101" }).success,
    ).toBe(false);
    expect(
      discountSchema.safeParse({ ...base, value: "10.555" }).success,
    ).toBe(false);
    expect(discountSchema.safeParse({ ...base, value: "0" }).success).toBe(
      false,
    );
    expect(
      discountSchema.safeParse({ ...base, code: "a" }).success,
    ).toBe(false);
    expect(
      discountSchema.safeParse({
        ...base,
        dateFrom: "2027-02-01T10:00",
      }).success,
    ).toBe(false);
    expect(
      discountSchema.safeParse({
        ...base,
        type: "FIXED_AMOUNT",
        value: "150",
      }).success,
    ).toBe(true);
  });

  it("formats dates for datetime-local inputs", () => {
    expect(toDateTimeLocal(new Date(2026, 11, 23, 9, 5))).toBe(
      "2026-12-23T09:05",
    );
  });
});
