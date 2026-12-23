import type { OrderState } from "@/shared/api/types";

export const ORDER_STATES: OrderState[] = [
  "PENDING",
  "ACCEPTED",
  "READY",
  "DELIVERED",
  "CANCELED",
];

export const ORDER_STATE_LABELS: Record<OrderState, string> = {
  PENDING: "Pendiente",
  ACCEPTED: "Aceptado",
  READY: "Listo",
  CANCELED: "Cancelado",
  DELIVERED: "Entregado",
};

export const ORDER_STATE_BADGE: Record<
  OrderState,
  "neutral" | "brand" | "success" | "warning" | "danger"
> = {
  PENDING: "warning",
  ACCEPTED: "brand",
  READY: "brand",
  CANCELED: "danger",
  DELIVERED: "success",
};

export const NEXT_ORDER_STATES: Record<OrderState, OrderState[]> = {
  PENDING: ["ACCEPTED", "CANCELED"],
  ACCEPTED: ["READY", "CANCELED"],
  READY: ["DELIVERED", "CANCELED"],
  CANCELED: [],
  DELIVERED: [],
};

export function isOrderState(value: string): value is OrderState {
  return ORDER_STATES.includes(value as OrderState);
}
