import { productMock } from "@forit/domain";
import { MockedProductRepository } from "@infra/repos/mocks/mock-product-repo.js";
import { describe, test, expect } from "vitest";
import { getProducts } from "./getProducts.js";
//HAY QUE AGREGAR LOS DESCUENTOS A LOS PRODUCTOS

describe("getProduct", async () => {
  // const discountService = new MockedDiscountService([
  //   discountMock({
  //     active: true,
  //     productsApplied: ["1"],
  //     name: "OFERTAVERANO",
  //   }),
  // ]);
  test("Should return a paginated list of products", async () => {
    const productRepository = new MockedProductRepository([
      productMock({ id: "1" }),
      productMock({ id: "2" }),
    ]);
    const result = await getProducts(
      { productRepository },
      { page: 1, limit: 20 },
    );

    expect(result.items).toHaveLength(2);
    expect(result.total).toBe(2);
    expect(result.page).toBe(1);
    expect(result.limit).toBe(20);
  });

  test("if there are no products you should return an empty list", async () => {
    const productRepository = new MockedProductRepository([]);
    const result = await getProducts(
      { productRepository },
      { page: 1, limit: 20 },
    );

    expect(result.items).toHaveLength(0);
    expect(result.items).toStrictEqual([]);
    expect(result.total).toBe(0);
  });

  test("Should paginate products using page and limit", async () => {
    const productRepository = new MockedProductRepository([
      productMock({ id: "1" }),
      productMock({ id: "2" }),
      productMock({ id: "3" }),
      productMock({ id: "4" }),
      productMock({ id: "5" }),
    ]);

    const result = await getProducts(
      { productRepository },
      { page: 2, limit: 2 },
    );

    expect(result.total).toBe(5);
    expect(result.page).toBe(2);
    expect(result.limit).toBe(2);
    expect(result.items.map((product) => product.id)).toStrictEqual([
      "3",
      "4",
    ]);
  });
});
