import {
  Favorite,
  ProductNotFoundError,
  UnauthorizedError,
  UserRole,
  productMock,
  type AuthenticatedUser,
} from "@forit/domain";
import { describe, expect, test } from "vitest";
import { MockedFavoriteRepository } from "@infra/repos/mocks/mock-favorite-repo.js";
import { MockedProductRepository } from "@infra/repos/mocks/mock-product-repo.js";
import { addFavorite } from "./addFavorite.js";
import { listFavorites } from "./listFavorites.js";
import { removeFavorite } from "./removeFavorite.js";

const client: AuthenticatedUser = {
  userId: "client-1",
  role: UserRole.CLIENT,
};
const admin: AuthenticatedUser = { userId: "admin-1", role: UserRole.ADMIN };

describe("favorites Fase 5 use cases", () => {
  test("lists favorite products in favorite order", async () => {
    const p1 = productMock({ id: "p1", name: "Producto 1" });
    const p2 = productMock({ id: "p2", name: "Producto 2" });
    const productRepository = new MockedProductRepository([p1, p2]);
    const favoriteRepository = new MockedFavoriteRepository([
      new Favorite({ id: "f2", userId: client.userId, productId: "p2" }),
      new Favorite({ id: "f1", userId: client.userId, productId: "p1" }),
    ]);

    const result = await listFavorites(
      { favoriteRepository, productRepository },
      { actor: client },
    );

    expect(result.map((product) => product.id)).toEqual(["p2", "p1"]);
  });

  test("returns an empty list when the user has no favorites", async () => {
    const result = await listFavorites(
      {
        favoriteRepository: new MockedFavoriteRepository(),
        productRepository: new MockedProductRepository([]),
      },
      { actor: client },
    );

    expect(result).toEqual([]);
  });

  test("rejects ADMIN actors in favorite use cases", async () => {
    const favoriteRepository = new MockedFavoriteRepository();
    const productRepository = new MockedProductRepository([]);

    await expect(
      listFavorites({ favoriteRepository, productRepository }, { actor: admin }),
    ).rejects.toThrow(UnauthorizedError);
    await expect(
      addFavorite(
        { favoriteRepository, productRepository },
        { actor: admin, dto: { productId: "p1" } },
      ),
    ).rejects.toThrow(UnauthorizedError);
    await expect(
      removeFavorite(
        { favoriteRepository },
        { actor: admin, dto: { productId: "p1" } },
      ),
    ).rejects.toThrow(UnauthorizedError);
  });

  test("adds a favorite once and is idempotent", async () => {
    const productRepository = new MockedProductRepository([
      productMock({ id: "p1" }),
    ]);
    const favoriteRepository = new MockedFavoriteRepository();

    const first = await addFavorite(
      { favoriteRepository, productRepository },
      { actor: client, dto: { productId: "p1" } },
    );
    const second = await addFavorite(
      { favoriteRepository, productRepository },
      { actor: client, dto: { productId: "p1" } },
    );

    expect(second.id).toBe(first.id);
    expect(favoriteRepository.favorites).toHaveLength(1);
  });

  test("rejects adding a favorite for a missing product", async () => {
    await expect(
      addFavorite(
        {
          favoriteRepository: new MockedFavoriteRepository(),
          productRepository: new MockedProductRepository([]),
        },
        { actor: client, dto: { productId: "missing" } },
      ),
    ).rejects.toThrow(ProductNotFoundError);
  });

  test("removes a favorite and is idempotent", async () => {
    const favoriteRepository = new MockedFavoriteRepository([
      new Favorite({ id: "f1", userId: client.userId, productId: "p1" }),
    ]);

    await removeFavorite(
      { favoriteRepository },
      { actor: client, dto: { productId: "p1" } },
    );
    await removeFavorite(
      { favoriteRepository },
      { actor: client, dto: { productId: "p1" } },
    );

    expect(favoriteRepository.favorites).toHaveLength(0);
  });
});
