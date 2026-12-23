import type { DiscountType } from "@forit/domain";

export interface ProductDiscountDTO {
  id: string;
  name: string;
  type: DiscountType;
  value: number;
}

export interface ProductResponseDTO {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  price: number;
  finalPrice: number;
  discount: ProductDiscountDTO | null;
  stock: number;
  categoryId: string;
}
