export interface CreateProductDTO {
  name: string;
  description: string;
  imageUrl: string;
  price: number;
  stock?: number | undefined;
  categoryId: string;
}
