import { describe, expect, test } from "vitest";
import { Money } from "./Money.js";

describe("Money", () => {
  test("accepts values with up to two decimals despite float precision", () => {
    for (const value of [10.55, 19.99, 1299.99, 0.29, 12.34, 100]) {
      expect(new Money(value).toNumber()).toBe(value);
    }
  });

  test("rejects values with more than two decimals", () => {
    expect(() => new Money(10.555)).toThrow("Max 2 decimal places allowed");
  });

  test("rejects zero, negative and non-finite values", () => {
    expect(() => new Money(0)).toThrow("Money must be greater than zero");
    expect(() => new Money(-1)).toThrow("Money must be greater than zero");
    expect(() => new Money(Number.NaN)).toThrow("Invalid money value");
    expect(() => new Money(Number.POSITIVE_INFINITY)).toThrow(
      "Invalid money value",
    );
  });
});
