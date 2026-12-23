import { api } from "@/shared/api/client";
import type {
  CreateDiscountInput,
  Discount,
  DiscountFilters,
  Paginated,
  UpdateDiscountInput,
} from "@/shared/api/types";

function buildQuery(filters: DiscountFilters): string {
  const params = new URLSearchParams();

  if (filters.page !== undefined) params.set("page", String(filters.page));
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters.search) params.set("search", filters.search);
  if (filters.kind) params.set("kind", filters.kind);

  const query = params.toString();
  return query ? `?${query}` : "";
}

export function getAdminDiscounts(
  filters: DiscountFilters = {},
): Promise<Paginated<Discount>> {
  return api.get<Paginated<Discount>>(`/discounts${buildQuery(filters)}`);
}

export function getAdminDiscount(id: string): Promise<Discount> {
  return api.get<Discount>(`/discounts/getById/${encodeURIComponent(id)}`);
}

export function createDiscount(input: CreateDiscountInput): Promise<Discount> {
  return api.post<Discount>("/discounts/create", input);
}

export function updateDiscount(
  id: string,
  input: UpdateDiscountInput,
): Promise<Discount> {
  return api.patch<Discount>(
    `/discounts/update/${encodeURIComponent(id)}`,
    input,
  );
}

export function deleteDiscount(id: string): Promise<void> {
  return api.delete<void>(`/discounts/delete/${encodeURIComponent(id)}`);
}
