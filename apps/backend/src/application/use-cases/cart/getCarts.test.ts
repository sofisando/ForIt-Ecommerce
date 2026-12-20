import { cartMock, UnauthorizedError, UserRole } from "@forit/domain";
import { describe, test, expect } from "vitest";
import type { CartRepository } from "@forit/domain";
import { getCarts } from "./getCarts.js";

describe("getCarts", () => {
  const carts = [
    cartMock({ id: "cart-1" }),
    cartMock({ id: "cart-2" }),
    cartMock({ id: "cart-3" }),
  ];

  const cartRepository: CartRepository = {
    getById: async () => null,
    getAll: async (_filters, { skip, take }) => ({
      items: carts.slice(skip, skip + take),
      total: carts.length,
    }),
    save: async () => {},
    delete: async () => {},
    getCartByUserId: async () => null,
  };

  test("Should return paginated carts for an admin", async () => {
    const result = await getCarts(
      { cartRepository },
      {
        actor: { userId: "admin-1", role: UserRole.ADMIN },
        dto: { page: 2, limit: 2 },
      },
    );

    expect(result.total).toBe(3);
    expect(result.page).toBe(2);
    expect(result.limit).toBe(2);
    expect(result.items.map((cart) => cart.id)).toStrictEqual(["cart-3"]);
  });

  test("Should reject non-admin users", async () => {
    await expect(
      getCarts(
        { cartRepository },
        {
          actor: { userId: "client-1", role: UserRole.CLIENT },
          dto: { page: 1, limit: 20 },
        },
      ),
    ).rejects.toThrow(UnauthorizedError);
  });
});
