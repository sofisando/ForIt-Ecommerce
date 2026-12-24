import {
  Cart,
  CartEmptyError,
  CartItem,
  InsufficientStockError,
  InvalidOrderStateError,
  Order,
  OrderNotFoundError,
  OrderState,
  ProductNotFoundError,
  UnauthorizedError,
  UserRole,
  productMock,
  type CartRepository,
  type CreateOrderFromCartInput,
  type OrderRepository,
} from "@forit/domain";
import { Money } from "@forit/domain/dist/ValueObjects/Money.js";
import { MockedDiscountRepository } from "@infra/repos/mocks/mock-discount-repo.js";
import { MockedProductRepository } from "@infra/repos/mocks/mock-product-repo.js";
import { MockedVariantRepository } from "@infra/repos/mocks/mock-variant-repo.js";
import { describe, expect, test } from "vitest";
import { checkout } from "./checkout.js";
import { getOrderById } from "./getOrderById.js";

function makeCart(itemProductId = "p1", quantity = 2) {
  return new Cart(
    "cart-1",
    "user-1",
    itemProductId ? [new CartItem("item-1", itemProductId, quantity)] : [],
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
    getCartByUserId: async () => cart,
  };
}

function makeOrderRepository(
  createResult?: (input: CreateOrderFromCartInput) => Order,
  existingOrder?: Order,
): OrderRepository {
  return {
    getById: async () => existingOrder ?? null,
    getAll: async () => ({ items: existingOrder ? [existingOrder] : [], total: existingOrder ? 1 : 0 }),
    save: async () => {},
    delete: async () => {},
    getByUserId: async () => ({ items: existingOrder ? [existingOrder] : [], total: existingOrder ? 1 : 0 }),
    createFromCart: async (input) => (createResult ? createResult(input) : input.order),
    updateState: async () => {
      throw new Error("not used");
    },
  };
}

const client = { userId: "user-1", role: UserRole.CLIENT };
const variantRepository = new MockedVariantRepository();

describe("checkout and orders", () => {
  test("creates an order snapshot with total from the cart", async () => {
    const product = productMock({
      id: "p1",
      name: "Producto",
      imageUrl: "",
      price: new Money(10.5),
      stock: 5,
    });
    let captured: CreateOrderFromCartInput | null = null;

    const order = await checkout(
      {
        cartRepository: makeCartRepository(makeCart()),
        productRepository: new MockedProductRepository([product]),
        discountRepository: new MockedDiscountRepository(),
        variantRepository,
        orderRepository: makeOrderRepository((input) => {
          captured = input;
          return input.order;
        }),
      },
      { actor: client },
    );

    expect(captured?.cartId).toBe("cart-1");
    expect(order.state).toBe(OrderState.PENDING);
    expect(order.total).toBe(21);
    expect(order.products).toEqual([
      {
        productId: "p1",
        name: "Producto",
        imageUrl: "",
        price: 10.5,
        originalPrice: 10.5,
        quantity: 2,
        subtotal: 21,
      },
    ]);
  });

  test("rejects empty carts, non-clients and insufficient stock", async () => {
    const productRepository = new MockedProductRepository([
      productMock({ id: "p1", price: new Money(10), stock: 1 }),
    ]);
    const orderRepository = makeOrderRepository();

    await expect(
      checkout(
        {
          cartRepository: makeCartRepository(makeCart("", 0)),
          productRepository,
          discountRepository: new MockedDiscountRepository(),
        variantRepository,
          orderRepository,
        },
        { actor: client },
      ),
    ).rejects.toThrow(CartEmptyError);

    await expect(
      checkout(
        {
          cartRepository: makeCartRepository(makeCart()),
          productRepository,
          discountRepository: new MockedDiscountRepository(),
        variantRepository,
          orderRepository,
        },
        { actor: { userId: "admin-1", role: UserRole.ADMIN } },
      ),
    ).rejects.toThrow(UnauthorizedError);

    await expect(
      checkout(
        {
          cartRepository: makeCartRepository(makeCart()),
          productRepository,
          discountRepository: new MockedDiscountRepository(),
        variantRepository,
          orderRepository,
        },
        { actor: client },
      ),
    ).rejects.toThrow(InsufficientStockError);

    await expect(
      checkout(
        {
          cartRepository: makeCartRepository(makeCart("missing", 1)),
          productRepository,
          discountRepository: new MockedDiscountRepository(),
        variantRepository,
          orderRepository,
        },
        { actor: client },
      ),
    ).rejects.toThrow(ProductNotFoundError);
  });

  test("validates order state transitions in the domain", () => {
    const order = new Order({
      id: "order-1",
      userId: "user-1",
      products: [
        {
          productId: "p1",
          name: "Producto",
          imageUrl: "",
          price: 10,
          quantity: 1,
          subtotal: 10,
        },
      ],
      branchId: null,
      total: 10,
      state: OrderState.PENDING,
      date: new Date(),
    });

    order.changeState(OrderState.ACCEPTED);
    order.changeState(OrderState.READY);
    order.changeState(OrderState.DELIVERED);
    expect(order.state).toBe(OrderState.DELIVERED);

    expect(() => order.changeState(OrderState.CANCELED)).toThrow(
      InvalidOrderStateError,
    );
  });

  test("hides other users' orders from clients", async () => {
    const order = new Order({
      id: "order-1",
      userId: "someone-else",
      products: [
        {
          productId: "p1",
          name: "Producto",
          imageUrl: "",
          price: 10,
          quantity: 1,
          subtotal: 10,
        },
      ],
      branchId: null,
      total: 10,
      state: OrderState.PENDING,
      date: new Date(),
    });

    await expect(
      getOrderById(
        { orderRepository: makeOrderRepository(undefined, order) },
        { actor: client, id: "order-1" },
      ),
    ).rejects.toThrow(OrderNotFoundError);
  });

  test("lets clients read their own orders and admins read any order", async () => {
    const order = new Order({
      id: "order-1",
      userId: "user-1",
      products: [
        {
          productId: "p1",
          name: "Producto",
          imageUrl: "",
          price: 10,
          quantity: 1,
          subtotal: 10,
        },
      ],
      branchId: null,
      total: 10,
      state: OrderState.PENDING,
      date: new Date(),
      customer: { name: "Cliente", email: "cliente@tienda.local" },
    });
    const orderRepository = makeOrderRepository(undefined, order);

    await expect(
      getOrderById({ orderRepository }, { actor: client, id: "order-1" }),
    ).resolves.toBe(order);

    await expect(
      getOrderById(
        { orderRepository },
        { actor: { userId: "admin-1", role: UserRole.ADMIN }, id: "order-1" },
      ),
    ).resolves.toBe(order);
  });

  test("returns OrderNotFound for missing orders", async () => {
    await expect(
      getOrderById(
        { orderRepository: makeOrderRepository(undefined) },
        { actor: client, id: "missing" },
      ),
    ).rejects.toThrow(OrderNotFoundError);
  });
});
