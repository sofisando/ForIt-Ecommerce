import { api } from "@/shared/api/client";
import type {
  Category,
  Paginated,
  Product,
  ProductFilters,
  ProductListResponse,
} from "@/shared/api/types";

function buildQuery(filters: ProductFilters): string {
  const params = new URLSearchParams();

  if (filters.page !== undefined) params.set("page", String(filters.page));
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters.search) params.set("search", filters.search);
  if (filters.categoryId) params.set("categoryId", filters.categoryId);
  if (filters.minPrice !== undefined) {
    params.set("minPrice", String(filters.minPrice));
  }
  if (filters.maxPrice !== undefined) {
    params.set("maxPrice", String(filters.maxPrice));
  }

  const query = params.toString();
  return query ? `?${query}` : "";
}

export function getProducts(
  filters: ProductFilters = {},
): Promise<Paginated<Product>> {
  return api.get<Paginated<Product>>(`/products${buildQuery(filters)}`);
}

export function getBestSellers(limit = 8): Promise<ProductListResponse> {
  return api.get<ProductListResponse>(
    `/products/best-sellers?limit=${limit}`,
  );
}

export function getProductById(id: string): Promise<Product> {
  return api.get<Product>(`/products/getById/${encodeURIComponent(id)}`);
}

export function getCategories(): Promise<Paginated<Category>> {
  return api.get<Paginated<Category>>("/categories?limit=100");
}
