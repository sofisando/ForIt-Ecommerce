import {
  Cart,
  CartItem,
  Discount,
  DiscountType,
  InsufficientStockError,
  InvalidVariantError,
  ProductNotFoundError,
  UnauthorizedError,
  UserRole,
  VariantNotFoundError,
  priceCartWithDiscounts,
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
import { removeCartItem } from "./cart/removeCartItem.js";
import { updateCartItemQuantity } from "./cart/updateCartItemQuantity.js";
import { checkout } from "./order/checkout.js";
import { createProduct } from "./product/create-product.js";
import { updateProduct } from "./product/update-product.js";

const ADMIN: AuthenticatedUser = { userId: "admin-1", role: UserRole.ADMIN };
const CLIENT: AuthenticatedUser = { userId: "client-1", role: UserRole.CLIENT };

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

function makeDiscount(overrides: Partial<ConstructorParameters<typeof Discount>[0]> = {}) {
  return new Discount({
    id: overrides.id ?? crypto.randomUUID(),
    name: overrides.name ?? "Oferta",
    type: overrides.type ?? DiscountType.PERCENTAGE,
    value: overrides.value ?? 10,
    code: overrides.code ?? null,
    productsApplied: overrides.productsApplied ?? [],
    categoriesApplied: overrides.categoriesApplied ?? [],
    active: overrides.active ?? true,
    dateFrom: overrides.dateFrom ?? new Date("2026-01-01T00:00:00.000Z"),
    dateTo: overrides.dateTo ?? new Date("2027-01-01T00:00:00.000Z"),
  });
}

describe("product variants Fase 5", () => {
  test("creates a product with variants, including base-price fallback and override price", async () => {
    const productRepository = new MockedProductRepository([]);
    const variantRepository = new MockedVariantRepository();
    const imageUploadRepository = new MockedImageUploadRepository();

    const product = await createProduct(
      { productRepository, variantRepository, imageUploadRepository },
      {
        actor: ADMIN,
        dto: {
          name: "Remera",
          description: "Remera de algodón",
          imageUrl: "",
          price: 100,
          categoryId: "cat-1",
          variants: [
            { name: "Talle S", price: null, stock: 3 },
            { name: "Talle M", price: 120.5, stock: 5 },
          ],
        },
      },
    );

    expect(productRepository.products).toHaveLength(1);
    expect(variantRepository.variants).toHaveLength(2);
    const medium = variantRepository.variants.find((v) => v.name === "Talle M");
    const small = variantRepository.variants.find((v) => v.name === "Talle S");
    expect(small?.price).toBeNull();
    expect(small?.stock).toBe(3);
    expect(medium?.price?.amount).toBe(120.5);
    expect(medium?.productId).toBe(product.id);
  });

  test("rejects duplicated variant names and unauthorized actors", async () => {
    const deps = {
      productRepository: new MockedProductRepository([]),
      variantRepository: new MockedVariantRepository(),
      imageUploadRepository: new MockedImageUploadRepository(),
    };
    const baseDto = {
      name: "Remera",
      description: "Desc",
      imageUrl: "",
      price: 100,
      categoryId: "cat-1",
    };

    await expect(
      createProduct(
        { ...deps, productRepository: new MockedProductRepository([]) },
        {
          actor: ADMIN,
          dto: {
            ...baseDto,
            variants: [
              { name: "Rojo", price: null, stock: 1 },
              { name: " rojo ", price: null, stock: 2 },
            ],
          },
        },
      ),
    ).rejects.toThrow(InvalidVariantError);

    await expect(
      createProduct(deps, {
        actor: CLIENT,
        dto: {
          ...baseDto,
          variants: [{ name: "Rojo", price: null, stock: 1 }],
        },
      }),
    ).rejects.toThrow(UnauthorizedError);
  });

  test("updates, creates and removes variants on update", async () => {
    const product = productMock({ id: "p1", price: new Money(100), stock: 0 });
    const keep = variantMock({
      id: "v1",
      productId: "p1",
      name: "Chica",
      price: new Money(90),
      stock: 2,
    });
    const remove = variantMock({
      id: "v2",
      productId: "p1",
      name: "Grande",
      price: null,
      stock: 4,
    });
    const productRepository = new MockedProductRepository([product]);
    const variantRepository = new MockedVariantRepository([keep, remove]);
    const imageStorage = new MockImageStorage();
    const imageUploadRepository = new MockedImageUploadRepository();

    await updateProduct(
      { productRepository, variantRepository, imageStorage, imageUploadRepository },
      {
        actor: ADMIN,
        id: "p1",
        dto: {
          variants: [
            { id: "v1", name: "Chica", price: 95, stock: 6 },
            { name: "Mediana", price: null, stock: 3 },
          ],
        },
      },
    );

    const remaining = await variantRepository.getByProductId("p1");
    expect(remaining.map((v) => v.name).sort()).toEqual(["Chica", "Mediana"]);
    expect(remaining.find((v) => v.id === "v1")?.price?.amount).toBe(95);
    expect(remaining.find((v) => v.name === "Mediana")?.price).toBeNull();

    await expect(
      updateProduct(
        { productRepository, variantRepository, imageStorage, imageUploadRepository },
        {
          actor: ADMIN,
          id: "p1",
          dto: { variants: [{ id: "missing", name: "X", price: null, stock: 1 }] },
        },
      ),
    ).rejects.toThrow(VariantNotFoundError);
  });

  test("cart lines distinguish variants, apply variant stock and pricing, and require selection", async () => {
    const product = productMock({
      id: "p1",
      categoryId: "cat-1",
      price: new Money(100),
      stock: 99,
    });
    const small = variantMock({
      id: "v-small",
      productId: "p1",
      name: "S",
      price: null,
      stock: 2,
    });
    const medium = variantMock({
      id: "v-medium",
      productId: "p1",
      name: "M",
      price: new Money(120),
      stock: 5,
    });
    const offer = makeDiscount({
      id: "offer",
      name: "10%",
      value: 10,
      productsApplied: ["p1"],
    });
    const cart = makeCart();
    const deps = {
      cartRepository: makeCartRepository(cart),
      productRepository: new MockedProductRepository([product]),
      variantRepository: new MockedVariantRepository([small, medium]),
      discountRepository: new MockedDiscountRepository([offer]),
    };

    await expect(
      addItemToCart(deps, { actor: CLIENT, dto: { productId: "p1", quantity: 1 } }),
    ).rejects.toThrow(InvalidVariantError);

    await expect(
      addItemToCart(deps, {
        actor: CLIENT,
        dto: { productId: "p1", quantity: 1, variantId: "v-other" },
      }),
    ).rejects.toThrow(VariantNotFoundError);

    const first = await addItemToCart(deps, {
      actor: CLIENT,
      dto: { productId: "p1", quantity: 2, variantId: "v-small" },
    });
    expect(first.items).toHaveLength(1);
    expect(first.items[0]).toMatchObject({
      productId: "p1",
      variantId: "v-small",
      variant: { id: "v-small", name: "S" },
      stock: 2,
      originalPrice: 100,
      price: 90,
      subtotal: 180,
    });

    await expect(
      addItemToCart(deps, {
        actor: CLIENT,
        dto: { productId: "p1", quantity: 1, variantId: "v-small" },
      }),
    ).rejects.toThrow(InsufficientStockError);

    const second = await addItemToCart(deps, {
      actor: CLIENT,
      dto: { productId: "p1", quantity: 1, variantId: "v-medium" },
    });
    expect(second.items).toHaveLength(2);
    expect(second.items.find((i) => i.variantId === "v-medium")).toMatchObject({
      originalPrice: 120,
      price: 108,
      stock: 5,
    });

    const updated = await updateCartItemQuantity(deps, {
      actor: CLIENT,
      dto: { productId: "p1", quantity: 3, variantId: "v-medium" },
    });
    expect(
      updated.items.find((i) => i.variantId === "v-medium")?.quantity,
    ).toBe(3);

    const removed = await removeCartItem(deps, {
      actor: CLIENT,
      dto: { productId: "p1", variantId: "v-small" },
    });
    expect(removed.items.map((i) => i.variantId)).toEqual(["v-medium"]);
  });

  test("checkout snapshots the selected variant and uses variant pricing", async () => {
    const product = productMock({
      id: "p1",
      name: "Remera",
      categoryId: "cat-1",
      imageUrl: "",
      price: new Money(100),
      stock: 99,
    });
    const medium = variantMock({
      id: "v-medium",
      productId: "p1",
      name: "M",
      price: new Money(120),
      stock: 5,
    });
    let captured: CreateOrderFromCartInput | null = null;

    const order = await checkout(
      {
        cartRepository: makeCartRepository(
          makeCart([new CartItem("item-1", "p1", 2, "v-medium")]),
        ),
        productRepository: new MockedProductRepository([product]),
        variantRepository: new MockedVariantRepository([medium]),
        discountRepository: new MockedDiscountRepository(),
        orderRepository: makeOrderRepository((input) => {
          captured = input;
        }),
      },
      { actor: CLIENT },
    );

    expect(captured?.cartId).toBe("cart-1");
    expect(order.total).toBe(240);
    expect(order.products[0]).toMatchObject({
      productId: "p1",
      price: 120,
      quantity: 2,
      subtotal: 240,
      variant: { id: "v-medium", name: "M" },
    });

    await expect(
      checkout(
        {
          cartRepository: makeCartRepository(
            makeCart([new CartItem("item-2", "missing", 1)]),
          ),
          productRepository: new MockedProductRepository([]),
          variantRepository: new MockedVariantRepository(),
          discountRepository: new MockedDiscountRepository(),
          orderRepository: makeOrderRepository(),
        },
        { actor: CLIENT },
      ),
    ).rejects.toThrow(ProductNotFoundError);
  });

  test("product responses expose per-variant effective/final prices and stock", () => {
    const product = productMock({
      id: "p1",
      categoryId: "cat-1",
      price: new Money(100),
      stock: 99,
    });
    const variants = [
      variantMock({ id: "v1", productId: "p1", name: "S", price: null, stock: 2 }),
      variantMock({
        id: "v2",
        productId: "p1",
        name: "M",
        price: new Money(120),
        stock: 3,
      }),
    ];
    const offer = makeDiscount({
      id: "offer",
      name: "10%",
      value: 10,
      productsApplied: ["p1"],
    });
    const now = new Date("2026-12-23T12:00:00.000Z");

    const dto = ProductMapper.toResponseDTO(product, {
      variants,
      discounts: [offer],
      now,
    });

    expect(dto.stock).toBe(5);
    expect(dto.price).toBe(100);
    expect(dto.finalPrice).toBe(90);
    expect(dto.variants).toEqual([
      {
        id: "v1",
        name: "S",
        price: null,
        effectivePrice: 100,
        finalPrice: 90,
        discount: { id: "offer", name: "10%", type: DiscountType.PERCENTAGE, value: 10 },
        stock: 2,
        imageUrl: null,
      },
      {
        id: "v2",
        name: "M",
        price: 120,
        effectivePrice: 120,
        finalPrice: 108,
        discount: { id: "offer", name: "10%", type: DiscountType.PERCENTAGE, value: 10 },
        stock: 3,
        imageUrl: null,
      },
    ]);
  });

  test("pricing engine prices variant lines with their own unit price", () => {
    const result = priceCartWithDiscounts({
      items: [
        {
          productId: "p1",
          variantId: "v1",
          categoryId: "cat-1",
          quantity: 1,
          unitPrice: 50,
        },
        {
          productId: "p1",
          variantId: "v2",
          categoryId: "cat-1",
          quantity: 1,
          unitPrice: 80,
        },
      ],
      discounts: [],
      coupon: null,
      now: new Date("2026-12-23T12:00:00.000Z"),
    });

    expect(result.items.map((item) => item.variantId)).toEqual(["v1", "v2"]);
    expect(result.total).toBe(130);
  });
});
