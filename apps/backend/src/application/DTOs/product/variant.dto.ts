export interface CreateProductVariantDTO {
  name: string;
  price?: number | null | undefined;
  stock: number;
}

export interface UpdateProductVariantDTO extends CreateProductVariantDTO {
  id?: string | undefined;
}
