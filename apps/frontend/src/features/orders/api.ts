import { api } from "@/shared/api/client";
import type {
  Order,
  OrderFilters,
  OrderState,
  Paginated,
} from "@/shared/api/types";

function buildQuery(filters: OrderFilters): string {
  const params = new URLSearchParams();

  if (filters.page !== undefined) params.set("page", String(filters.page));
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters.state) params.set("state", filters.state);

  const query = params.toString();
  return query ? `?${query}` : "";
}

export function checkout(): Promise<Order> {
  return api.post<Order>("/orders/checkout");
}

export function getMyOrders(
  filters: OrderFilters = {},
): Promise<Paginated<Order>> {
  return api.get<Paginated<Order>>(`/orders/myOrders${buildQuery(filters)}`);
}

export function getAdminOrders(
  filters: OrderFilters = {},
): Promise<Paginated<Order>> {
  return api.get<Paginated<Order>>(`/orders${buildQuery(filters)}`);
}

export function getOrderById(id: string): Promise<Order> {
  return api.get<Order>(`/orders/getById/${encodeURIComponent(id)}`);
}

export function updateOrderState(
  id: string,
  state: OrderState,
): Promise<Order> {
  return api.patch<Order>(
    `/orders/updateState/${encodeURIComponent(id)}`,
    { state },
  );
}
