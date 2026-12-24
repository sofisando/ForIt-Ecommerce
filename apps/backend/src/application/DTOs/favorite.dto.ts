import type { ProductResponseDTO } from "./product/response-product.dto.js";

export interface FavoriteResponseDTO {
  productId: string;
  createdAt: Date;
}

export interface FavoriteListResponseDTO {
  items: ProductResponseDTO[];
  total: number;
}

export interface AddFavoriteDTO {
  productId: string;
}

export interface RemoveFavoriteDTO {
  productId: string;
}
