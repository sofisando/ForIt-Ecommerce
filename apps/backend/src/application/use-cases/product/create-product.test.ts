import { InvalidImageError, UnauthorizedError, UserRole } from "@forit/domain";
import { describe, expect, test } from "vitest";
import { createProduct } from "./create-product.js";
import { MockedImageUploadRepository } from "@infra/repos/mocks/mock-image-upload-repo.js";
import { MockedProductRepository } from "@infra/repos/mocks/mock-product-repo.js";
import { MockedVariantRepository } from "@infra/repos/mocks/mock-variant-repo.js";

describe("createProduct", async () => {
  test("should create a new product", async () => {
    const productRepository = new MockedProductRepository([]);
    const variantRepository = new MockedVariantRepository();
    const imageUploadRepository = new MockedImageUploadRepository([
      {
        publicId: "forit/products/other-product",
        url: "http://example.com/other-product.jpg",
        createdAt: new Date(),
      },
    ]);
    const result = await createProduct(
      { productRepository, variantRepository, imageUploadRepository },
      {
        actor: { userId: "user-1", role: UserRole.ADMIN },
        dto: {
          name: "Laptop",
          description: "new product",
          imageUrl: "http://example.com/other-product.jpg",
          imagePublicId: "forit/products/other-product",
          price: 8000.2,
          categoryId: "2",
        },
      },
    );

    expect(productRepository.products).toHaveLength(1);

    expect(result).toBe(productRepository.products[0]);

    expect(result.name).toBe("Laptop");
    expect(result.description).toBe("new product");
    expect(result.imageUrl).toBe("http://example.com/other-product.jpg");
    expect(result.categoryId).toBe("2");
    expect(result.price.amount).toBe(8000.2);
  });

  test("Should reject a manual imageUrl without pending upload", async () => {
    const productRepository = new MockedProductRepository([]);
    const variantRepository = new MockedVariantRepository();
    const imageUploadRepository = new MockedImageUploadRepository();
    await expect(
      createProduct(
        { productRepository, variantRepository, imageUploadRepository },
        {
          actor: { userId: "user-1", role: UserRole.ADMIN },
          dto: {
            name: "Laptop",
            description: "new product",
            imageUrl: "http://example.com/manual.jpg",
            price: 8000.2,
            categoryId: "2",
          },
        },
      ),
    ).rejects.toThrow(InvalidImageError);

    expect(productRepository.products).toHaveLength(0);
  });

  test("Should return unauthorized if user is not ADMIN", async () => {
    const productRepository = new MockedProductRepository([]);
    const variantRepository = new MockedVariantRepository();
    const imageUploadRepository = new MockedImageUploadRepository();
    await expect(
      createProduct(
        { productRepository, variantRepository, imageUploadRepository },
        {
          actor: { userId: "user-2", role: UserRole.CLIENT },
          dto: {
            description: "new product",
            imageUrl: "http://example.com/other-product.jpg",
            name: "Laptop",
            price: 8000.0,
            categoryId: crypto.randomUUID(),
          },
        },
      ),
    ).rejects.toThrow(UnauthorizedError);
  });
});
