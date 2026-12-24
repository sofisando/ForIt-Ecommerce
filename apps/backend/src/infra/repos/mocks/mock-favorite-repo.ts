import type { Favorite, FavoriteRepository } from "@forit/domain";

export class MockedFavoriteRepository implements FavoriteRepository {
  favorites: Favorite[] = [];

  constructor(favorites: Favorite[] = []) {
    this.favorites = favorites;
  }

  async getByUserId(userId: string): Promise<Favorite[]> {
    return this.favorites.filter((favorite) => favorite.userId === userId);
  }

  async findByUserAndProduct(
    userId: string,
    productId: string,
  ): Promise<Favorite | null> {
    return (
      this.favorites.find(
        (favorite) =>
          favorite.userId === userId && favorite.productId === productId,
      ) ?? null
    );
  }

  async save(favorite: Favorite): Promise<void> {
    const exists = await this.findByUserAndProduct(
      favorite.userId,
      favorite.productId,
    );

    if (!exists) {
      this.favorites.unshift(favorite);
    }
  }

  async deleteByUserAndProduct(
    userId: string,
    productId: string,
  ): Promise<void> {
    this.favorites = this.favorites.filter(
      (favorite) =>
        !(favorite.userId === userId && favorite.productId === productId),
    );
  }
}
