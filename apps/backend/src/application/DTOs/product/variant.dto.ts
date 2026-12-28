export interface CreateProductVariantDTO {
  name: string;
  price?: number | null | undefined;
  stock: number;
  imageUrl?: string | null | undefined;
  imagePublicId?: string | null | undefined;
}

export interface UpdateProductVariantDTO extends CreateProductVariantDTO {
  id?: string | undefined;
}
