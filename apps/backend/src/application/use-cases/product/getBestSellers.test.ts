import { productMock } from "@forit/domain";
import { MockedProductRepository } from "@infra/repos/mocks/mock-product-repo.js";
import { describe, expect, test } from "vitest";
import { getBestSellers } from "./getBestSellers.js";

describe("getBestSellers", () => {
  test("returns best sellers limited by the requested amount", async () => {
    const productRepository = new MockedProductRepository([
      productMock({ id: "p1" }),
      productMock({ id: "p2" }),
      productMock({ id: "p3" }),
    ]);
    let receivedLimit: number | undefined;
    const original = productRepository.getBestSellers.bind(productRepository);
    productRepository.getBestSellers = async (limit: number) => {
      receivedLimit = limit;
      return original(limit);
    };

    const result = await getBestSellers({ productRepository }, { limit: 2 });

    expect(receivedLimit).toBe(2);
    expect(result.map((product) => product.id)).toEqual(["p1", "p2"]);
  });

  test("returns an empty list when there are no sales", async () => {
    const productRepository = new MockedProductRepository([]);

    const result = await getBestSellers({ productRepository }, { limit: 8 });

    expect(result).toEqual([]);
  });
});
