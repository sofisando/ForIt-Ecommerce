import { describe, expect, it } from "vitest";
import {
  IMAGE_UPLOAD_MAX_BYTES,
  parsePrice,
  parseStock,
  productSchema,
  validateImageFile,
} from "./schemas";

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

  it("acepta variantes con precio propio o vacío y rechaza nombres duplicados", () => {
    expect(
      productSchema.safeParse({
        ...base,
        variants: [
          { name: "Talle S", price: "", stock: "3" },
          { name: "Talle M", price: "1299,50", stock: "0" },
        ],
      }).success,
    ).toBe(true);

    expect(
      productSchema.safeParse({
        ...base,
        variants: [
          { name: "Talle S", price: "", stock: "3" },
          { name: " talle s ", price: "10", stock: "1" },
        ],
      }).success,
    ).toBe(false);

    expect(
      productSchema.safeParse({
        ...base,
        variants: [{ name: "", price: "10", stock: "1" }],
      }).success,
    ).toBe(false);

    expect(
      productSchema.safeParse({
        ...base,
        variants: [{ name: "Talle S", price: "0", stock: "1" }],
      }).success,
    ).toBe(false);

    expect(
      productSchema.safeParse({
        ...base,
        variants: [{ name: "Talle S", price: "", stock: "-1" }],
      }).success,
    ).toBe(false);

    expect(
      productSchema.safeParse({
        ...base,
        variants: [
          {
            name: "Rojo",
            price: "",
            stock: "2",
            imageUrl: "https://example.com/rojo.jpg",
          },
        ],
      }).success,
    ).toBe(true);
    expect(
      productSchema.safeParse({
        ...base,
        variants: [
          {
            name: "Rojo",
            price: "",
            stock: "2",
            imageUrl: "javascript:alert(1)",
          },
        ],
      }).success,
    ).toBe(false);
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

  it("valida tipo, vacío y tamaño máximo de imagen", () => {
    expect(
      validateImageFile(new File(["jpg"], "foto.jpg", { type: "image/jpeg" })),
    ).toBeNull();
    expect(
      validateImageFile(new File(["png"], "foto.png", { type: "image/png" })),
    ).toBeNull();
    expect(
      validateImageFile(new File(["webp"], "foto.webp", { type: "image/webp" })),
    ).toBeNull();
    expect(
      validateImageFile(new File(["svg"], "foto.svg", { type: "image/svg+xml" })),
    ).toMatch(/JPEG, PNG o WebP/);
    expect(
      validateImageFile(new File([], "vacio.png", { type: "image/png" })),
    ).toMatch(/vacío/);

    const oversized = new File(["x"], "grande.png", { type: "image/png" });
    Object.defineProperty(oversized, "size", {
      value: IMAGE_UPLOAD_MAX_BYTES + 1,
    });
    expect(validateImageFile(oversized)).toMatch(/5 MB/);
  });
});
