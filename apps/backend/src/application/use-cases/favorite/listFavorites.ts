import {
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  type FavoriteRepository,
  type Product,
  type ProductRepository,
} from "@forit/domain";

interface ListFavoritesDeps {
  favoriteRepository: FavoriteRepository;
  productRepository: ProductRepository;
}

interface ListFavoritesPayload {
  actor: AuthenticatedUser;
}

export async function listFavorites(
  { favoriteRepository, productRepository }: ListFavoritesDeps,
  { actor }: ListFavoritesPayload,
): Promise<Product[]> {
  if (actor.role !== UserRole.CLIENT) {
    throw new UnauthorizedError();
  }

  const favorites = await favoriteRepository.getByUserId(actor.userId);

  if (favorites.length === 0) {
    return [];
  }

  const products = await productRepository.getByIds(
    favorites.map((favorite) => favorite.productId),
  );
  const productsMap = new Map(products.map((product) => [product.id, product]));

  return favorites
    .map((favorite) => productsMap.get(favorite.productId))
    .filter((product): product is Product => Boolean(product));
}
