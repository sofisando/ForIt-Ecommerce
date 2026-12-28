import {
  Cart,
  CartItem,
  InvalidImageError,
  UnauthorizedError,
  UserRole,
  productMock,
  variantMock,
  type AuthenticatedUser,
  type CartRepository,
  type CreateOrderFromCartInput,
  type OrderRepository,
} from "@forit/domain";
import { Money } from "@forit/domain/dist/ValueObjects/Money.js";
import { ProductMapper } from "@infra/mappers/product.mapper.js";
import { MockedDiscountRepository } from "@infra/repos/mocks/mock-discount-repo.js";
import { MockedImageUploadRepository } from "@infra/repos/mocks/mock-image-upload-repo.js";
import { MockedProductRepository } from "@infra/repos/mocks/mock-product-repo.js";
import { MockedVariantRepository } from "@infra/repos/mocks/mock-variant-repo.js";
import { MockImageStorage } from "@infra/services/mocks/mock-image-storage.js";
import { describe, expect, test } from "vitest";
import { addItemToCart } from "./cart/addItemToCart.js";
import { checkout } from "./order/checkout.js";
import { createProduct } from "./product/create-product.js";
import { deleteProduct } from "./product/delete-product.js";
import { updateProduct } from "./product/update-product.js";
import { cleanupAbandonedImages } from "./upload/cleanupAbandonedImages.js";
import { releaseImage } from "./upload/releaseImage.js";

const ADMIN: AuthenticatedUser = { userId: "admin-1", role: UserRole.ADMIN };
const CLIENT: AuthenticatedUser = { userId: "client-1", role: UserRole.CLIENT };

function pendingUpload(publicId: string, url: string, createdAt?: Date) {
  return { publicId, url, createdAt: createdAt ?? new Date() };
}

function makeCart(items: CartItem[] = []) {
  return new Cart(
    "cart-1",
    CLIENT.userId,
    items,
    new Date("2026-12-01T00:00:00.000Z"),
    new Date("2026-12-01T00:00:00.000Z"),
  );
}

function makeCartRepository(cart: Cart): CartRepository {
  return {
    getById: async () => cart,
    getAll: async () => ({ items: [cart], total: 1 }),
    save: async () => {},
    delete: async () => {},
    getCartByUserId: async (userId) =>
      userId === cart.userId ? cart : null,
  };
}

function makeOrderRepository(
  onCapture?: (input: CreateOrderFromCartInput) => void,
): OrderRepository {
  return {
    getById: async () => null,
    getAll: async () => ({ items: [], total: 0 }),
    save: async () => {},
    delete: async () => {},
    getByUserId: async () => ({ items: [], total: 0 }),
    createFromCart: async (input) => {
      onCapture?.(input);
      return input.order;
    },
    updateState: async () => {
      throw new Error("not used");
    },
  };
}

describe("variant images and automatic asset cleanup (Fase 5)", () => {
  test("creates product and variant images from tracked uploads and consumes pending rows", async () => {
    const productRepository = new MockedProductRepository([]);
    const variantRepository = new MockedVariantRepository();
    const imageUploadRepository = new MockedImageUploadRepository([
      pendingUpload("forit/products/product", "https://cdn.test/product.jpg"),
      pendingUpload("forit/products/red", "https://cdn.test/red.jpg"),
    ]);

    const product = await createProduct(
      {
        productRepository,
        variantRepository,
        imageUploadRepository,
      },
      {
        actor: ADMIN,
        dto: {
          name: "Auriculares",
          description: "Con cancelación de ruido",
          imageUrl: "https://cdn.test/product.jpg",
          imagePublicId: "forit/products/product",
          price: 100,
          categoryId: "cat-1",
          variants: [
            {
              name: "Rojo",
              price: null,
              stock: 2,
              imageUrl: "https://cdn.test/red.jpg",
              imagePublicId: "forit/products/red",
            },
          ],
        },
      },
    );

    expect(product.imagePublicId).toBe("forit/products/product");
    const [variant] = await variantRepository.getByProductId(product.id);
    expect(variant?.imageUrl).toBe("https://cdn.test/red.jpg");
    expect(variant?.imagePublicId).toBe("forit/products/red");
    expect(imageUploadRepository.uploads).toHaveLength(0);
  });

  test("rejects imagePublicIds that were not uploaded or do not match the URL", async () => {
    const productRepository = new MockedProductRepository([]);
    const variantRepository = new MockedVariantRepository();
    const imageUploadRepository = new MockedImageUploadRepository([]);

    await expect(
      createProduct(
        { productRepository, variantRepository, imageUploadRepository },
        {
          actor: ADMIN,
          dto: {
            name: "Auriculares",
            description: "Desc",
            imageUrl: "https://cdn.test/forged.jpg",
            imagePublicId: "forit/products/forged",
            price: 100,
            categoryId: "cat-1",
          },
        },
      ),
    ).rejects.toThrow(InvalidImageError);

    expect(productRepository.products).toHaveLength(0);
  });

  test("replaces and removes product/variant images deleting old assets and consuming new uploads", async () => {
    const product = productMock({
      id: "p1",
      imageUrl: "https://cdn.test/old-product.jpg",
      imagePublicId: "forit/products/old-product",
    });
    const kept = variantMock({
      id: "v1",
      productId: "p1",
      name: "Rojo",
      imageUrl: "https://cdn.test/old-red.jpg",
      imagePublicId: "forit/products/old-red",
    });
    const removed = variantMock({
      id: "v2",
      productId: "p1",
      name: "Verde",
      imageUrl: "https://cdn.test/old-green.jpg",
      imagePublicId: "forit/products/old-green",
    });
    const productRepository = new MockedProductRepository([product]);
    const variantRepository = new MockedVariantRepository([kept, removed]);
    const imageStorage = new MockImageStorage();
    const imageUploadRepository = new MockedImageUploadRepository([
      pendingUpload("forit/products/new-product", "https://cdn.test/new-product.jpg"),
      pendingUpload("forit/products/new-red", "https://cdn.test/new-red.jpg"),
    ]);

    await updateProduct(
      {
        productRepository,
        variantRepository,
        imageStorage,
        imageUploadRepository,
      },
      {
        actor: ADMIN,
        id: "p1",
        dto: {
          imageUrl: "https://cdn.test/new-product.jpg",
          imagePublicId: "forit/products/new-product",
          variants: [
            {
              id: "v1",
              name: "Rojo",
              price: null,
              stock: 5,
              imageUrl: "https://cdn.test/new-red.jpg",
              imagePublicId: "forit/products/new-red",
            },
          ],
        },
      },
    );

    const [updatedVariant] = await variantRepository.getByProductId("p1");
    expect(updatedVariant?.imageUrl).toBe("https://cdn.test/new-red.jpg");
    expect(updatedVariant?.imagePublicId).toBe("forit/products/new-red");
    expect(product.imagePublicId).toBe("forit/products/new-product");
    expect(imageStorage.deletedPublicIds.sort()).toEqual([
      "forit/products/old-green",
      "forit/products/old-product",
      "forit/products/old-red",
    ]);
    expect(imageUploadRepository.uploads).toHaveLength(0);
  });

  test("deleting a product removes its main and variant images", async () => {
    const product = productMock({
      id: "p-del",
      imagePublicId: "forit/products/del-product",
    });
    const variant = variantMock({
      id: "v-del",
      productId: "p-del",
      imageUrl: "https://cdn.test/del-variant.jpg",
      imagePublicId: "forit/products/del-variant",
    });
    const productRepository = new MockedProductRepository([product]);
    const variantRepository = new MockedVariantRepository([variant]);
    const imageStorage = new MockImageStorage();

    await deleteProduct(
      { productRepository, variantRepository, imageStorage },
      { actor: ADMIN, dto: { id: "p-del" } },
    );

    expect(imageStorage.deletedPublicIds.sort()).toEqual([
      "forit/products/del-product",
      "forit/products/del-variant",
    ]);
  });

  test("product responses expose variant images", () => {
    const product = productMock({ id: "p1", categoryId: "cat-1" });
    const variant = variantMock({
      id: "v1",
      productId: "p1",
      name: "Rojo",
      imageUrl: "https://cdn.test/red.jpg",
    });

    const dto = ProductMapper.toResponseDTO(product, {
      variants: [variant],
      discounts: [],
      now: new Date("2026-12-24T00:00:00.000Z"),
    });

    expect(dto.variants[0]?.imageUrl).toBe("https://cdn.test/red.jpg");
  });

  test("cart and checkout use the selected variant image with product fallback", async () => {
    const product = productMock({
      id: "p1",
      imageUrl: "https://cdn.test/base.jpg",
      categoryId: "cat-1",
      price: new Money(100),
    });
    const red = variantMock({
      id: "v-red",
      productId: "p1",
      name: "Rojo",
      imageUrl: "https://cdn.test/red.jpg",
      stock: 3,
    });
    const plain = variantMock({
      id: "v-plain",
      productId: "p1",
      name: "Sin foto",
      imageUrl: null,
      stock: 2,
    });
    const variantRepository = new MockedVariantRepository([red, plain]);
    const productRepository = new MockedProductRepository([product]);
    const discountRepository = new MockedDiscountRepository();
    const cart = makeCart();
    const cartRepository = makeCartRepository(cart);

    const response = await addItemToCart(
      { cartRepository, productRepository, variantRepository, discountRepository },
      {
        actor: CLIENT,
        dto: { productId: "p1", variantId: "v-red", quantity: 1 },
      },
    );
    expect(response.items[0]?.imageUrl).toBe("https://cdn.test/red.jpg");

    let captured: CreateOrderFromCartInput | null = null;
    const order = await checkout(
      {
        cartRepository: makeCartRepository(
          makeCart([
            new CartItem("i1", "p1", 1, "v-red"),
            new CartItem("i2", "p1", 1, "v-plain"),
          ]),
        ),
        productRepository,
        variantRepository,
        discountRepository,
        orderRepository: makeOrderRepository((input) => {
          captured = input;
        }),
      },
      { actor: CLIENT },
    );

    expect(captured?.order.products[0]?.imageUrl).toBe(
      "https://cdn.test/red.jpg",
    );
    expect(captured?.order.products[1]?.imageUrl).toBe(
      "https://cdn.test/base.jpg",
    );
    expect(order.products[0]?.imageUrl).toBe("https://cdn.test/red.jpg");
  });

  test("releaseImage deletes pending unreferenced assets and only untracks referenced ones", async () => {
    const imageStorage = new MockImageStorage();
    const imageUploadRepository = new MockedImageUploadRepository([
      pendingUpload("forit/products/pending", "https://cdn.test/pending.jpg"),
      pendingUpload("forit/products/used", "https://cdn.test/used.jpg"),
    ]);
    imageUploadRepository.referencedPublicIds.add("forit/products/used");

    await releaseImage(
      { imageStorage, imageUploadRepository },
      { actor: ADMIN, publicId: "forit/products/pending" },
    );
    await releaseImage(
      { imageStorage, imageUploadRepository },
      { actor: ADMIN, publicId: "forit/products/used" },
    );
    await releaseImage(
      { imageStorage, imageUploadRepository },
      { actor: ADMIN, publicId: "forit/products/missing" },
    );

    expect(imageStorage.deletedPublicIds).toEqual(["forit/products/pending"]);
    expect(imageUploadRepository.uploads).toHaveLength(0);

    await expect(
      releaseImage(
        { imageStorage, imageUploadRepository },
        { actor: CLIENT, publicId: "forit/products/pending" },
      ),
    ).rejects.toThrow(UnauthorizedError);
  });

  test("cleanupAbandonedImages removes stale uploads and keeps fresh or failed ones", async () => {
    const now = new Date("2026-12-24T12:00:00.000Z");
    const oldDate = new Date("2026-12-22T12:00:00.000Z");
    const freshDate = new Date("2026-12-24T11:30:00.000Z");
    const imageStorage = new MockImageStorage();
    const imageUploadRepository = new MockedImageUploadRepository([
      pendingUpload("forit/products/old-orphan", "https://cdn.test/old.jpg", oldDate),
      pendingUpload("forit/products/old-used", "https://cdn.test/used.jpg", oldDate),
      pendingUpload("forit/products/fresh", "https://cdn.test/fresh.jpg", freshDate),
    ]);
    imageUploadRepository.referencedPublicIds.add("forit/products/old-used");

    const result = await cleanupAbandonedImages(
      { imageStorage, imageUploadRepository },
      { now },
    );

    expect(result).toEqual({ deleted: 1, skipped: 1, failed: 0 });
    expect(imageStorage.deletedPublicIds).toEqual([
      "forit/products/old-orphan",
    ]);
    expect(
      imageUploadRepository.uploads.map((upload) => upload.publicId),
    ).toEqual(["forit/products/fresh"]);

    imageStorage.failDelete = true;
    imageUploadRepository.uploads.push(
      pendingUpload("forit/products/fail", "https://cdn.test/fail.jpg", oldDate),
    );

    const failedResult = await cleanupAbandonedImages(
      { imageStorage, imageUploadRepository },
      { now },
    );

    expect(failedResult).toEqual({ deleted: 0, skipped: 0, failed: 1 });
    expect(
      await imageUploadRepository.findByPublicId("forit/products/fail"),
    ).not.toBeNull();
  });
});
