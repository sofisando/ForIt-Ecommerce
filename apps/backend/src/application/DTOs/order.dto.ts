import type { OrderState } from "@forit/domain";
import type { PaginationQueryDTO } from "./pagination.dto.js";

export interface GetOrdersDTO extends PaginationQueryDTO {
  state?: OrderState | undefined;
}

export interface UpdateOrderStateDTO {
  state: OrderState;
}

export interface OrderItemResponseDTO {
  productId: string;
  name: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface OrderResponseDTO {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  state: OrderState;
  total: number;
  date: Date;
  items: OrderItemResponseDTO[];
}
