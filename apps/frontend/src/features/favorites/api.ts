import { api } from "@/shared/api/client";
import type { Product } from "@/shared/api/types";

interface FavoritesResponse {
  items: Product[];
  total: number;
}

interface FavoriteResponse {
  productId: string;
  createdAt: string;
}

export async function getFavorites(): Promise<Product[]> {
  const response = await api.get<FavoritesResponse>("/favorites");
  return response.items;
}

export function addFavorite(productId: string): Promise<FavoriteResponse> {
  return api.post<FavoriteResponse>(
    `/favorites/${encodeURIComponent(productId)}`,
  );
}

export function removeFavorite(productId: string): Promise<void> {
  return api.delete<void>(`/favorites/${encodeURIComponent(productId)}`);
}
