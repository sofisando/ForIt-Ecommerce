import type { RemoveFavoriteDTO } from "@app/DTOs/favorite.dto.js";
import {
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  type FavoriteRepository,
} from "@forit/domain";

interface RemoveFavoriteDeps {
  favoriteRepository: FavoriteRepository;
}

interface RemoveFavoritePayload {
  actor: AuthenticatedUser;
  dto: RemoveFavoriteDTO;
}

export async function removeFavorite(
  { favoriteRepository }: RemoveFavoriteDeps,
  { actor, dto }: RemoveFavoritePayload,
): Promise<void> {
  if (actor.role !== UserRole.CLIENT) {
    throw new UnauthorizedError();
  }

  await favoriteRepository.deleteByUserAndProduct(actor.userId, dto.productId);
}
