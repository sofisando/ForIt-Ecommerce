import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getProductById, getProducts } from "@/features/catalog/api";
import { queryKeys } from "@/shared/api/query-keys";
import type { ProductFilters } from "@/shared/api/types";

export function useAdminProducts(filters: ProductFilters) {
  return useQuery({
    queryKey: queryKeys.adminProducts(filters),
    queryFn: () => getProducts(filters),
    placeholderData: keepPreviousData,
  });
}

export function useAdminProduct(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.adminProduct(id ?? ""),
    queryFn: () => getProductById(id ?? ""),
    enabled: Boolean(id),
  });
}
