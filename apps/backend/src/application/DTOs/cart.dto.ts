import type { DiscountType } from "@forit/domain";
import type { PaginationQueryDTO } from "./pagination.dto.js";

//no se hace un createCartDTO porque no se le pasan items al crear el carrito
// no se hace un getCartsDTO porque no es común filtrar acá, acá se filtraría por productos que tiene un carrito que todavia no se compra... por lo menos ahora no me sirve, depsues puede ser.

export interface DeleteCartDTO {
  id: string;
}

export interface getCartByUserIdDTO {
  userId: string;
}

export interface GetCartsDTO extends PaginationQueryDTO {}

export interface AddItemToCartDTO {
  productId: string;
  quantity: number;
  variantId?: string | null | undefined;
}

export interface UpdateCartItemDTO {
  productId: string;
  quantity: number;
  variantId?: string | null | undefined;
}

export interface RemoveCartItemDTO {
  productId: string;
  variantId?: string | null | undefined;
}

export interface CartSummaryResponseDTO {
  id: string;
  userId: string;
  totalItems: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CartItemDiscountDTO {
  id: string;
  name: string;
  type: DiscountType;
  value: number;
  amount: number;
}

export interface CartItemVariantDTO {
  id: string;
  name: string;
}

export interface CartItemResponseDTO {
  productId: string;
  name: string;
  imageUrl: string;
  stock: number;
  quantity: number;
  originalPrice: number;
  price: number;
  originalSubtotal: number;
  subtotal: number;
  discount: number;
  discountApplied: CartItemDiscountDTO | null;
  variantId?: string | null;
  variant?: CartItemVariantDTO | null;
}

export interface CartCouponDTO {
  code: string;
  name: string;
  type: DiscountType;
  value: number;
  discount: number;
}

export interface CartResponseDTO {
  id: string;
  userId: string;
  totalItems: number;
  subtotal: number;
  offerDiscount: number;
  couponDiscount: number;
  discountTotal: number;
  total: number;
  couponCode: string | null;
  coupon: CartCouponDTO | null;
  items: CartItemResponseDTO[];
  createdAt: Date;
  updatedAt: Date;
}
