import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/shared/api/query-keys";
import type { DiscountFilters } from "@/shared/api/types";
import { getCoupons, getOffers } from "../api";

export function usePublicOffers(filters: DiscountFilters = {}) {
  return useQuery({
    queryKey: queryKeys.publicOffers(filters),
    queryFn: () => getOffers(filters),
  });
}

export function usePublicCoupons(filters: DiscountFilters = {}) {
  return useQuery({
    queryKey: queryKeys.publicCoupons(filters),
    queryFn: () => getCoupons(filters),
  });
}
