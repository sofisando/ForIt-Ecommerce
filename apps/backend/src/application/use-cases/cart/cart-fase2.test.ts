import {
  Cart,
  CartItemNotFoundError,
  InsufficientStockError,
  ProductNotFoundError,
  UserRole,
  productMock,
  type CartRepository,
} from "@forit/domain";
import { Money } from "@forit/domain/dist/ValueObjects/Money.js";
import { MockedDiscountRepository } from "@infra/repos/mocks/mock-discount-repo.js";
import { MockedProductRepository } from "@infra/repos/mocks/mock-product-repo.js";
import { MockedVariantRepository } from "@infra/repos/mocks/mock-variant-repo.js";
import { describe, expect, test } from "vitest";
import { addItemToCart } from "./addItemToCart.js";
import { clearCart } from "./clearCart.js";
import { removeCartItem } from "./removeCartItem.js";
import { updateCartItemQuantity } from "./updateCartItemQuantity.js";

function makeCart() {
  return new Cart(
    "cart-1",
    "user-1",
    [],
    new Date("2026-01-01T00:00:00.000Z"),
    new Date("2026-01-01T00:00:00.000Z"),
  );
}

function makeCartRepository(cart: Cart): CartRepository {
  return {
    getById: async () => cart,
    getAll: async () => ({ items: [cart], total: 1 }),
    save: async () => {},
    delete: async () => {},
    getCartByUserId: async (userId) => (userId === cart.userId ? cart : null),
  };
}

const actor = { userId: "user-1", role: UserRole.CLIENT };
const variantRepository = new MockedVariantRepository();

describe("cart Fase 2 use cases", () => {
  test("adds items, returns the updated cart and validates stock", async () => {
    const cart = makeCart();
    const productRepository = new MockedProductRepository([
      productMock({ id: "p1", price: new Money(10.5), stock: 3 }),
    ]);
    const deps = {
      cartRepository: makeCartRepository(cart),
      productRepository,
      discountRepository: new MockedDiscountRepository(),
      variantRepository,
    };

    const result = await addItemToCart(deps, {
      actor,
      dto: { productId: "p1", quantity: 2 },
    });

    expect(result.items).toEqual([
      {
        productId: "p1",
        name: expect.any(String),
        imageUrl: expect.any(String),
        originalPrice: 10.5,
        price: 10.5,
        stock: 3,
        quantity: 2,
        originalSubtotal: 21,
        subtotal: 21,
        discount: 0,
        discountApplied: null,
      },
    ]);
    expect(result.subtotal).toBe(21);
    expect(result.offerDiscount).toBe(0);
    expect(result.couponDiscount).toBe(0);
    expect(result.discountTotal).toBe(0);
    expect(result.couponCode).toBeNull();
    expect(result.coupon).toBeNull();
    expect(result.total).toBe(21);
    expect(result.totalItems).toBe(2);

    await expect(
      addItemToCart(deps, {
        actor,
        dto: { productId: "p1", quantity: 2 },
      }),
    ).rejects.toThrow(InsufficientStockError);
  });

  test("rejects missing products on add", async () => {
    const productRepository = new MockedProductRepository([]);

    await expect(
      addItemToCart(
        {
          cartRepository: makeCartRepository(makeCart()),
          productRepository,
          discountRepository: new MockedDiscountRepository(),
          variantRepository,
        },
        { actor, dto: { productId: "missing", quantity: 1 } },
      ),
    ).rejects.toThrow(ProductNotFoundError);
  });

  test("updates quantity and rejects missing items or insufficient stock", async () => {
    const cart = makeCart();
    const productRepository = new MockedProductRepository([
      productMock({ id: "p1", price: new Money(5), stock: 2 }),
    ]);
    const deps = {
      cartRepository: makeCartRepository(cart),
      productRepository,
      discountRepository: new MockedDiscountRepository(),
      variantRepository,
    };

    await addItemToCart(deps, {
      actor,
      dto: { productId: "p1", quantity: 1 },
    });

    const updated = await updateCartItemQuantity(deps, {
      actor,
      dto: { productId: "p1", quantity: 2 },
    });
    expect(updated.items[0]?.quantity).toBe(2);

    await expect(
      updateCartItemQuantity(deps, {
        actor,
        dto: { productId: "p1", quantity: 3 },
      }),
    ).rejects.toThrow(InsufficientStockError);

    await expect(
      updateCartItemQuantity(deps, {
        actor,
        dto: { productId: "missing", quantity: 1 },
      }),
    ).rejects.toThrow(CartItemNotFoundError);
  });

  test("removes items and clears the cart", async () => {
    const cart = makeCart();
    const productRepository = new MockedProductRepository([
      productMock({ id: "p1", price: new Money(5), stock: 5 }),
      productMock({ id: "p2", price: new Money(7), stock: 5 }),
    ]);
    const deps = {
      cartRepository: makeCartRepository(cart),
      productRepository,
      discountRepository: new MockedDiscountRepository(),
      variantRepository,
    };

    await addItemToCart(deps, { actor, dto: { productId: "p1", quantity: 1 } });
    await addItemToCart(deps, { actor, dto: { productId: "p2", quantity: 2 } });

    const removed = await removeCartItem(deps, {
      actor,
      dto: { productId: "p1" },
    });
    expect(removed.items.map((item) => item.productId)).toEqual(["p2"]);

    await expect(
      removeCartItem(deps, { actor, dto: { productId: "p1" } }),
    ).rejects.toThrow(CartItemNotFoundError);

    const cleared = await clearCart(deps, { actor });
    expect(cleared.items).toEqual([]);
    expect(cleared.totalItems).toBe(0);
    expect(cleared.total).toBe(0);
  });
});
