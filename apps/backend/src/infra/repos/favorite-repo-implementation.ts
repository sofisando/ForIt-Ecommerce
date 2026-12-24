import type { Favorite, FavoriteRepository } from "@forit/domain";
import type { PrismaClient } from "@infra/generated/prisma/client.js";
import { FavoriteMapper } from "@infra/mappers/favorite.mapper.js";

export class FavoriteRepositoryPrisma implements FavoriteRepository {
  private db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  async getByUserId(userId: string) {
    const rows = await this.db.favorite.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });

    return rows.map((row) => FavoriteMapper.toDomain(row));
  }

  async findByUserAndProduct(userId: string, productId: string) {
    const row = await this.db.favorite.findUnique({
      where: {
        userId_productId: { userId, productId },
      },
    });

    if (!row) return null;

    return FavoriteMapper.toDomain(row);
  }

  async save(favorite: Favorite): Promise<void> {
    await this.db.favorite.upsert({
      where: {
        userId_productId: {
          userId: favorite.userId,
          productId: favorite.productId,
        },
      },
      create: {
        id: favorite.id,
        userId: favorite.userId,
        productId: favorite.productId,
        createdAt: favorite.createdAt,
      },
      update: {},
    });
  }

  async deleteByUserAndProduct(
    userId: string,
    productId: string,
  ): Promise<void> {
    await this.db.favorite.deleteMany({
      where: { userId, productId },
    });
  }
}
