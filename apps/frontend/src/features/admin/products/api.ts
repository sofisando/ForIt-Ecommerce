import { api } from "@/shared/api/client";
import type { Product } from "@/shared/api/types";

export interface ProductVariantInput {
  id?: string;
  name: string;
  price: number | null;
  stock: number;
}

export interface ProductInput {
  name: string;
  description: string;
  imageUrl: string;
  price: number;
  stock: number;
  categoryId: string;
  variants?: ProductVariantInput[];
}

export function createProduct(input: ProductInput): Promise<Product> {
  return api.post<Product>("/products/create", input);
}

export function updateProduct(
  id: string,
  input: Partial<ProductInput>,
): Promise<Product> {
  return api.patch<Product>(`/products/update/${encodeURIComponent(id)}`, input);
}

export function deleteProduct(id: string): Promise<void> {
  return api.delete<void>(`/products/delete/${encodeURIComponent(id)}`);
}

export interface UploadImageResponse {
  url: string;
}

export function uploadProductImage(file: File): Promise<UploadImageResponse> {
  const formData = new FormData();

  formData.append("image", file);

  return api.postForm<UploadImageResponse>("/uploads/images", formData, {
    timeoutMs: 30_000,
  });
}
