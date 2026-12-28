import type { CreateProductVariantDTO } from "./variant.dto.js";

export interface CreateProductDTO {
  name: string;
  description: string;
  imageUrl: string;
  imagePublicId?: string | null | undefined;
  price: number;
  stock?: number | undefined;
  categoryId: string;
  variants?: CreateProductVariantDTO[] | undefined;
}
