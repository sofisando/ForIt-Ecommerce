import {
  Cart,
  CartItem,
  Category,
  Discount,
  DiscountAlreadyExistsError,
  DiscountNotFoundError,
  DiscountType,
  InvalidCouponError,
  InvalidDiscountError,
  OrderState,
  ProductNotFoundError,
  UnauthorizedError,
  UserRole,
  findBestOfferForItem,
  priceCartWithDiscounts,
  productMock,
  type CartRepository,
  type CreateOrderFromCartInput,
  type OrderRepository,
} from "@forit/domain";
import { Money } from "@forit/domain/dist/ValueObjects/Money.js";
import { MockedCategoryRepository } from "@infra/repos/mocks/mock-category-repo.js";
import { MockedDiscountRepository } from "@infra/repos/mocks/mock-discount-repo.js";
import { MockedProductRepository } from "@infra/repos/mocks/mock-product-repo.js";
import { MockedVariantRepository } from "@infra/repos/mocks/mock-variant-repo.js";
import { describe, expect, test } from "vitest";
import { applyCoupon, removeCouponFromCart } from "../cart/applyCoupon.js";
import {
  createDiscount,
  deleteDiscount,
  getDiscounts,
  getPublicDiscounts,
  updateDiscount,
} from "../discount/index.js";
import { checkout } from "./checkout.js";

const NOW = new Date("2026-12-23T12:00:00.000Z");
const ACTOR = { userId: "user-1", role: UserRole.CLIENT };
const ADMIN = { userId: "admin-1", role: UserRole.ADMIN };
const variantRepository = new MockedVariantRepository();

function makeDiscount(
  overrides: Partial<ConstructorParameters<typeof Discount>[0]> = {},
) {
  return new Discount({
    id: overrides.id ?? crypto.randomUUID(),
    name: overrides.name ?? "Descuento",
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

function makeCart(couponCode: string | null = null, quantity = 2) {
  return new Cart(
    "cart-1",
    "user-1",
    [new CartItem("item-1", "p1", quantity)],
    NOW,
    NOW,
    couponCode,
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

function makeOrderRepository(
  createResult?: (input: CreateOrderFromCartInput) => ReturnType<typeof Object>,
): OrderRepository {
  return {
    getById: async () => null,
    getAll: async () => ({ items: [], total: 0 }),
    save: async () => {},
    delete: async () => {},
    getByUserId: async () => ({ items: [], total: 0 }),
    createFromCart: async (input) =>
      (createResult ? createResult(input) : input.order) as any,
    updateState: async () => {
      throw new Error("not used");
    },
  };
}

describe("discount pricing rules", () => {
  test("applies only the best automatic offer per item and coupon on discounted price", () => {
    const discounts = [
      makeDiscount({
        id: "offer-category-10",
        name: "10% categoría",
        value: 10,
        categoriesApplied: ["cat-1"],
      }),
      makeDiscount({
        id: "offer-product-20",
        name: "20% producto",
        value: 20,
        productsApplied: ["p1"],
      }),
      makeDiscount({
        id: "offer-global-5",
        name: "5 global",
        type: DiscountType.FIXED_AMOUNT,
        value: 5,
      }),
    ];
    const coupon = makeDiscount({
      id: "coupon-10",
      name: "Cupón 10",
      value: 10,
      code: "CUPON10",
      productsApplied: ["p1"],
    });

    const result = priceCartWithDiscounts({
      items: [
        {
          productId: "p1",
          categoryId: "cat-1",
          quantity: 2,
          unitPrice: 100,
        },
      ],
      discounts,
      coupon,
      now: NOW,
    });

    expect(result.subtotal).toBe(200);
    expect(result.offerDiscount).toBe(40);
    expect(result.couponDiscount).toBe(16);
    expect(result.discountTotal).toBe(56);
    expect(result.total).toBe(144);
    expect(result.items[0]?.finalUnitPrice).toBe(80);
    expect(result.items[0]?.discountApplied?.name).toBe("20% producto");
    expect(result.coupon?.code).toBe("CUPON10");
  });

  test("caps fixed coupons to eligible discounted subtotal and ignores inapplicable coupons", () => {
    const offer = makeDiscount({
      id: "offer-50",
      name: "50%",
      value: 50,
      productsApplied: ["p1"],
    });
    const coupon = makeDiscount({
      id: "coupon-fixed",
      name: "Fijo 80",
      type: DiscountType.FIXED_AMOUNT,
      value: 80,
      code: "FIJO80",
      productsApplied: ["p1"],
    });

    const capped = priceCartWithDiscounts({
      items: [
        {
          productId: "p1",
          categoryId: "cat-1",
          quantity: 1,
          unitPrice: 100,
        },
      ],
      discounts: [offer],
      coupon,
      now: NOW,
    });

    expect(capped.couponDiscount).toBe(50);
    expect(capped.total).toBe(0);
    expect(capped.discountTotal).toBe(100);

    const inapplicable = priceCartWithDiscounts({
      items: [
        {
          productId: "p2",
          categoryId: "cat-2",
          quantity: 1,
          unitPrice: 100,
        },
      ],
      discounts: [],
      coupon,
      now: NOW,
    });

    expect(inapplicable.coupon).toBeNull();
    expect(inapplicable.total).toBe(100);
  });

  test("ignores expired discounts and finds the best offer through the helper", () => {
    const expired = makeDiscount({
      id: "expired",
      value: 50,
      code: null,
      dateTo: new Date("2026-01-02T00:00:00.000Z"),
    });
    const active = makeDiscount({ id: "active", value: 15, code: null });

    expect(expired.isValidAt(NOW)).toBe(false);
    expect(
      findBestOfferForItem({
        discounts: [expired, active],
        productId: "p1",
        categoryId: "cat-1",
        unitPrice: 100,
        now: NOW,
      })?.discount.id,
    ).toBe("active");
  });
});

describe("discount domain validation", () => {
  test("normalizes codes and rejects invalid fields", () => {
    const discount = makeDiscount({ code: " cupon10 " });
    expect(discount.code).toBe("CUPON10");
    expect(discount.isCoupon).toBe(true);
    expect(discount.isGlobal).toBe(true);

    expect(() => makeDiscount({ code: "ab" })).toThrow(InvalidDiscountError);
    expect(() =>
      makeDiscount({ type: DiscountType.PERCENTAGE, value: 101 }),
    ).toThrow(InvalidDiscountError);
    expect(() => makeDiscount({ value: 0 })).toThrow(InvalidDiscountError);
    expect(() => makeDiscount({ value: 10.555 })).toThrow(InvalidDiscountError);
    expect(() =>
      makeDiscount({
        dateFrom: new Date("2027-01-01T00:00:00.000Z"),
        dateTo: new Date("2026-01-01T00:00:00.000Z"),
      }),
    ).toThrow(InvalidDiscountError);
  });
});

describe("cart coupon use cases", () => {
  function setup() {
    const product = productMock({
      id: "p1",
      categoryId: "cat-1",
      price: new Money(100),
      stock: 5,
    });
    const offer = makeDiscount({
      id: "offer-10",
      name: "Oferta 10",
      value: 10,
      productsApplied: ["p1"],
    });
    const coupon = makeDiscount({
      id: "coupon-20",
      name: "Cupón 20",
      value: 20,
      code: "CUPON20",
      productsApplied: ["p1"],
    });
    const expiredCoupon = makeDiscount({
      id: "coupon-expired",
      name: "Vencido",
      value: 20,
      code: "VENCIDO20",
      dateTo: new Date("2026-01-02T00:00:00.000Z"),
    });

    const cart = makeCart();
    const discountRepository = new MockedDiscountRepository([
      offer,
      coupon,
      expiredCoupon,
    ]);
    const deps = {
      cartRepository: makeCartRepository(cart),
      productRepository: new MockedProductRepository([product]),
      discountRepository,
      variantRepository,
    };

    return { cart, deps };
  }

  test("applies and removes a valid coupon, calculating discount on the offered price", async () => {
    const { cart, deps } = setup();

    const result = await applyCoupon(deps, {
      actor: ACTOR,
      dto: { code: " cupon20 " },
    });

    expect(cart.couponCode).toBe("CUPON20");
    expect(result.couponCode).toBe("CUPON20");
    expect(result.subtotal).toBe(200);
    expect(result.offerDiscount).toBe(20);
    expect(result.couponDiscount).toBe(36);
    expect(result.total).toBe(144);
    expect(result.coupon?.discount).toBe(36);

    const removed = await removeCouponFromCart(deps, { actor: ACTOR });
    expect(cart.couponCode).toBeNull();
    expect(removed.couponCode).toBeNull();
    expect(removed.coupon).toBeNull();
    expect(removed.total).toBe(180);
  });

  test("rejects unknown or expired coupons", async () => {
    const { cart, deps } = setup();

    await expect(
      applyCoupon(deps, { actor: ACTOR, dto: { code: "NOEXISTE" } }),
    ).rejects.toThrow(InvalidCouponError);

    await expect(
      applyCoupon(deps, { actor: ACTOR, dto: { code: "VENCIDO20" } }),
    ).rejects.toThrow(InvalidCouponError);

    expect(cart.couponCode).toBeNull();
  });
});

describe("checkout with discounts", () => {
  function setup(couponCode: string | null) {
    const product = productMock({
      id: "p1",
      name: "Producto",
      categoryId: "cat-1",
      imageUrl: "",
      price: new Money(100),
      stock: 5,
    });
    const offer = makeDiscount({
      id: "offer-15",
      name: "Oferta 15",
      value: 15,
      productsApplied: ["p1"],
    });
    const coupon = makeDiscount({
      id: "coupon-10",
      name: "Cupón 10",
      value: 10,
      code: "CUPON10",
      productsApplied: ["p1"],
    });
    const cart = makeCart(couponCode);
    let captured: CreateOrderFromCartInput | null = null;
    const deps = {
      cartRepository: makeCartRepository(cart),
      productRepository: new MockedProductRepository([product]),
      discountRepository: new MockedDiscountRepository([offer, coupon]),
      variantRepository,
      orderRepository: makeOrderRepository((input) => {
        captured = input;
        return input.order;
      }),
    };

    return { deps, getCaptured: () => captured };
  }

  test("persists offer and coupon snapshots in the order", async () => {
    const { deps, getCaptured } = setup("CUPON10");

    const order = await checkout(deps, { actor: ACTOR });

    expect(order.state).toBe(OrderState.PENDING);
    expect(order.subtotal).toBe(200);
    expect(order.offerDiscount).toBe(30);
    expect(order.couponDiscount).toBe(17);
    expect(order.couponCode).toBe("CUPON10");
    expect(order.coupon).toEqual({
      code: "CUPON10",
      name: "Cupón 10",
      type: DiscountType.PERCENTAGE,
      value: 10,
      amount: 17,
    });
    expect(order.total).toBe(153);
    expect(order.products[0]).toMatchObject({
      productId: "p1",
      price: 85,
      originalPrice: 100,
      quantity: 2,
      subtotal: 170,
      discountApplied: {
        id: "offer-15",
        name: "Oferta 15",
        value: 15,
        amount: 30,
      },
    });
    expect(getCaptured()?.cartId).toBe("cart-1");
  });

  test("rejects a coupon that is no longer valid at checkout", async () => {
    const { deps } = setup("VENCIDO");

    await expect(checkout(deps, { actor: ACTOR })).rejects.toThrow(
      InvalidCouponError,
    );
  });
});

describe("admin discount CRUD use cases", () => {
  function setup() {
    const product = productMock({ id: "p1", categoryId: "cat-1" });
    const category = new Category("cat-1", "Categoría");
    const discountRepository = new MockedDiscountRepository();
    const deps = {
      discountRepository,
      productRepository: new MockedProductRepository([product]),
      categoryRepository: new MockedCategoryRepository([category]),
    };

    return { deps, discountRepository };
  }

  const baseDto = {
    name: "Descuento",
    type: DiscountType.PERCENTAGE,
    value: 10,
    code: null,
    active: true,
    dateFrom: new Date("2026-01-01T00:00:00.000Z"),
    dateTo: new Date("2027-01-01T00:00:00.000Z"),
    productsApplied: ["p1"],
    categoriesApplied: [],
  };

  test("creates, updates and deletes discounts as admin and rejects duplicate codes", async () => {
    const { deps, discountRepository } = setup();

    const created = await createDiscount(deps, {
      actor: ADMIN,
      dto: { ...baseDto, code: "nuevo10" },
    });
    expect(created.code).toBe("NUEVO10");
    expect(discountRepository.discounts).toHaveLength(1);

    await expect(
      createDiscount(deps, {
        actor: ADMIN,
        dto: { ...baseDto, name: "Otro", code: "NUEVO10" },
      }),
    ).rejects.toThrow(DiscountAlreadyExistsError);

    const updated = await updateDiscount(deps, {
      actor: ADMIN,
      id: created.id,
      dto: { value: 25, code: null, productsApplied: [] },
    });
    expect(updated.code).toBeNull();
    expect(updated.value).toBe(25);
    expect(updated.isGlobal).toBe(true);

    await deleteDiscount(deps, { actor: ADMIN, id: created.id });
    expect(discountRepository.discounts).toHaveLength(0);

    await expect(
      deleteDiscount(deps, { actor: ADMIN, id: created.id }),
    ).rejects.toThrow(DiscountNotFoundError);
  });

  test("requires admin and validates scope references", async () => {
    const { deps } = setup();

    await expect(
      createDiscount(deps, { actor: ACTOR, dto: baseDto }),
    ).rejects.toThrow(UnauthorizedError);

    await expect(
      getDiscounts(deps, {
        actor: ACTOR,
        dto: { page: 1, limit: 20 },
      }),
    ).rejects.toThrow(UnauthorizedError);

    await expect(
      createDiscount(deps, {
        actor: ADMIN,
        dto: { ...baseDto, productsApplied: ["missing"] },
      }),
    ).rejects.toThrow(ProductNotFoundError);
  });

  test("returns only active public offers or coupons", async () => {
    const discountRepository = new MockedDiscountRepository([
      makeDiscount({ id: "offer", code: null, active: true }),
      makeDiscount({ id: "coupon", code: "PUBLICO10", active: true }),
      makeDiscount({ id: "inactive", code: "INACTIVO", active: false }),
      makeDiscount({
        id: "future",
        code: "FUTURO",
        dateFrom: new Date("2099-01-01T00:00:00.000Z"),
        dateTo: new Date("2099-12-31T00:00:00.000Z"),
      }),
    ]);
    const deps = { discountRepository };

    const offers = await getPublicDiscounts(deps, {
      kind: "offer",
      dto: { page: 1, limit: 20 },
    });
    const coupons = await getPublicDiscounts(deps, {
      kind: "coupon",
      dto: { page: 1, limit: 20 },
    });

    expect(offers.items.map((item) => item.id)).toEqual(["offer"]);
    expect(coupons.items.map((item) => item.id)).toEqual(["coupon"]);
  });
});
