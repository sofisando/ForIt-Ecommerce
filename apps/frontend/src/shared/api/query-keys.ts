import type { ProductFilters } from "@/shared/api/types";

export const queryKeys = {
  me: ["me"] as const,
  cart: ["cart"] as const,
  products: (filters: ProductFilters) => ["products", filters] as const,
  product: (id: string) => ["product", id] as const,
  categories: ["categories"] as const,
  adminProducts: (filters: ProductFilters) =>
    ["admin", "products", filters] as const,
  adminProduct: (id: string) => ["admin", "product", id] as const,
  adminCategories: ["admin", "categories"] as const,
};
