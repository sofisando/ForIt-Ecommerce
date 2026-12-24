import type { OrderState } from "@forit/domain";
import type { PaginationQueryDTO } from "./pagination.dto.js";

export interface GetOrdersDTO extends PaginationQueryDTO {
  state?: OrderState | undefined;
}

export interface UpdateOrderStateDTO {
  state: OrderState;
}

export interface OrderItemDiscountDTO {
  id: string;
  name: string;
  type: string;
  value: number;
  amount: number;
}

export interface OrderItemVariantDTO {
  id: string;
  name: string;
}

export interface OrderItemResponseDTO {
  productId: string;
  name: string;
  imageUrl: string;
  unitPrice: number;
  originalUnitPrice: number;
  discount: number;
  discountApplied: OrderItemDiscountDTO | null;
  quantity: number;
  subtotal: number;
  variant?: OrderItemVariantDTO | null;
}

export interface OrderCouponDTO {
  code: string;
  name: string;
  type: string;
  value: number;
  amount: number;
}

export interface OrderResponseDTO {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  state: OrderState;
  subtotal: number;
  offerDiscount: number;
  couponDiscount: number;
  discountTotal: number;
  couponCode: string | null;
  coupon: OrderCouponDTO | null;
  total: number;
  date: Date;
  items: OrderItemResponseDTO[];
}
