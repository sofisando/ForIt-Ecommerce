export interface UpdateProductDTO {
  name?: string | undefined;
  description?: string | undefined;
  imageUrl?: string | undefined;
  price?: number | undefined;
  stock?: number | undefined;
  categoryId?: string | undefined;
}
