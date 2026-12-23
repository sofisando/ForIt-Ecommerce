import { api } from "@/shared/api/client";
import type { Discount, DiscountFilters, Paginated } from "@/shared/api/types";

function buildQuery(filters: DiscountFilters): string {
  const params = new URLSearchParams();

  if (filters.page !== undefined) params.set("page", String(filters.page));
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));

  const query = params.toString();
  return query ? `?${query}` : "";
}

export function getOffers(
  filters: DiscountFilters = {},
): Promise<Paginated<Discount>> {
  return api.get<Paginated<Discount>>(
    `/discounts/offers${buildQuery(filters)}`,
  );
}

export function getCoupons(
  filters: DiscountFilters = {},
): Promise<Paginated<Discount>> {
  return api.get<Paginated<Discount>>(
    `/discounts/coupons${buildQuery(filters)}`,
  );
}
