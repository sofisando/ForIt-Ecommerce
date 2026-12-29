import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/shared/api/query-keys";
import type { ProductFilters } from "@/shared/api/types";
import { getBestSellers, getCategories, getProductById, getProducts } from "../api";

export function useProducts(
  filters: ProductFilters,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: queryKeys.products(filters),
    queryFn: () => getProducts(filters),
    placeholderData: keepPreviousData,
    enabled: options?.enabled ?? true,
  });
}

export function useBestSellers(
  limit = 8,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: queryKeys.bestSellers(limit),
    queryFn: () => getBestSellers(limit),
    enabled: options?.enabled ?? true,
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.product(id ?? ""),
    queryFn: () => getProductById(id ?? ""),
    enabled: Boolean(id),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: getCategories,
    staleTime: 5 * 60_000,
  });
}
