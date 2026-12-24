import type { Favorite } from "../entities/favorite.js";

export interface FavoriteRepository {
  getByUserId(userId: string): Promise<Favorite[]>;
  findByUserAndProduct(
    userId: string,
    productId: string,
  ): Promise<Favorite | null>;
  save(favorite: Favorite): Promise<void>;
  deleteByUserAndProduct(userId: string, productId: string): Promise<void>;
}
