import { Favorite } from "@forit/domain";
import { FavoriteResponseDTO } from "@app/DTOs/index.js";
import { Favorite as PrismaFavorite } from "@infra/generated/prisma/client.js";

export class FavoriteMapper {
  static toDomain(row: PrismaFavorite): Favorite {
    return new Favorite({
      id: row.id,
      userId: row.userId,
      productId: row.productId,
      createdAt: row.createdAt,
    });
  }

  static toResponseDTO(favorite: Favorite): FavoriteResponseDTO {
    return {
      productId: favorite.productId,
      createdAt: favorite.createdAt,
    };
  }
}
