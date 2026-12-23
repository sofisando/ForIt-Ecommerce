import { describe, expect, it } from "vitest";
import { parsePrice, parseStock, productSchema } from "./schemas";

const base = {
  name: "Notebook",
  description: "Una notebook",
  imageUrl: "",
  price: "1299.99",
  stock: "10",
  categoryId: "cat-1",
};

describe("productSchema", () => {
  it("acepta un producto válido con imagen vacía", () => {
    expect(productSchema.safeParse(base).success).toBe(true);
  });

  it("acepta URL http/https", () => {
    expect(
      productSchema.safeParse({
        ...base,
        imageUrl: "https://example.com/img.jpg",
      }).success,
    ).toBe(true);
  });

  it("rechaza URLs con protocolos no permitidos", () => {
    expect(
      productSchema.safeParse({
        ...base,
        imageUrl: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });

  it("rechaza precio cero, negativo o con más de 2 decimales", () => {
    expect(productSchema.safeParse({ ...base, price: "0" }).success).toBe(
      false,
    );
    expect(productSchema.safeParse({ ...base, price: "-5" }).success).toBe(
      false,
    );
    expect(productSchema.safeParse({ ...base, price: "10.999" }).success).toBe(
      false,
    );
  });

  it("normaliza coma decimal al parsear precio", () => {
    expect(parsePrice("1299,50")).toBe(1299.5);
    expect(parsePrice("")).toBeNull();
    expect(parsePrice("abc")).toBeNull();
  });

  it("acepta stock 0 y rechaza negativos o decimales", () => {
    expect(productSchema.safeParse({ ...base, stock: "0" }).success).toBe(true);
    expect(productSchema.safeParse({ ...base, stock: "-1" }).success).toBe(
      false,
    );
    expect(productSchema.safeParse({ ...base, stock: "1.5" }).success).toBe(
      false,
    );
    expect(productSchema.safeParse({ ...base, stock: "" }).success).toBe(false);
  });

  it("parsea stock solo como entero no negativo", () => {
    expect(parseStock("0")).toBe(0);
    expect(parseStock("25")).toBe(25);
    expect(parseStock("-2")).toBeNull();
    expect(parseStock("2.5")).toBeNull();
    expect(parseStock("abc")).toBeNull();
  });
});
