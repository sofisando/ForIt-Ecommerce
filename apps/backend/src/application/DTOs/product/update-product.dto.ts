import type { UpdateProductVariantDTO } from "./variant.dto.js";

export interface UpdateProductDTO {
  name?: string | undefined;
  description?: string | undefined;
  imageUrl?: string | undefined;
  imagePublicId?: string | null | undefined;
  price?: number | undefined;
  stock?: number | undefined;
  categoryId?: string | undefined;
  variants?: UpdateProductVariantDTO[] | undefined;
}
