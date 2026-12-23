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
}

export interface UpdateCartItemDTO {
  productId: string;
  quantity: number;
}

export interface RemoveCartItemDTO {
  productId: string;
}

export interface CartSummaryResponseDTO {
  id: string;
  userId: string;
  totalItems: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CartItemResponseDTO {
  productId: string;
  name: string;
  imageUrl: string;
  price: number;
  stock: number;
  quantity: number;
  subtotal: number;
}

export interface CartResponseDTO {
  id: string;
  userId: string;
  totalItems: number;
  total: number;
  items: CartItemResponseDTO[];
  createdAt: Date;
  updatedAt: Date;
}
