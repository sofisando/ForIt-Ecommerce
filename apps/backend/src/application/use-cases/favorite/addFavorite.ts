import type { AddFavoriteDTO } from "@app/DTOs/favorite.dto.js";
import {
  Favorite,
  ProductNotFoundError,
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  type FavoriteRepository,
  type ProductRepository,
} from "@forit/domain";

interface AddFavoriteDeps {
  favoriteRepository: FavoriteRepository;
  productRepository: ProductRepository;
}

interface AddFavoritePayload {
  actor: AuthenticatedUser;
  dto: AddFavoriteDTO;
}

export async function addFavorite(
  { favoriteRepository, productRepository }: AddFavoriteDeps,
  { actor, dto }: AddFavoritePayload,
): Promise<Favorite> {
  if (actor.role !== UserRole.CLIENT) {
    throw new UnauthorizedError();
  }

  const product = await productRepository.getById(dto.productId);

  if (!product) {
    throw new ProductNotFoundError();
  }

  const existing = await favoriteRepository.findByUserAndProduct(
    actor.userId,
    dto.productId,
  );

  if (existing) {
    return existing;
  }

  const favorite = new Favorite({
    id: crypto.randomUUID(),
    userId: actor.userId,
    productId: dto.productId,
  });

  await favoriteRepository.save(favorite);

  return favorite;
}
