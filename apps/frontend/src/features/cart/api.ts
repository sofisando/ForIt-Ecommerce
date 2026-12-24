import { ApiError, api } from "@/shared/api/client";
import type { Cart } from "@/shared/api/types";

export async function getCart(): Promise<Cart | null> {
  try {
    return await api.get<Cart>("/carts/getByUserId");
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }

    throw error;
  }
}

export function createCart(): Promise<void> {
  return api.post<void>("/carts/create");
}

export function addItem(
  productId: string,
  quantity: number,
  variantId?: string | null,
): Promise<Cart> {
  return api.post<Cart>("/carts/addItem", {
    productId,
    quantity,
    ...(variantId ? { variantId } : {}),
  });
}

export function updateItem(
  productId: string,
  quantity: number,
  variantId?: string | null,
): Promise<Cart> {
  return api.patch<Cart>("/carts/updateItem", {
    productId,
    quantity,
    ...(variantId ? { variantId } : {}),
  });
}

export function removeItem(
  productId: string,
  variantId?: string | null,
): Promise<Cart> {
  const query = variantId
    ? `?variantId=${encodeURIComponent(variantId)}`
    : "";

  return api.delete<Cart>(
    `/carts/removeItem/${encodeURIComponent(productId)}${query}`,
  );
}

export function clearCart(): Promise<Cart> {
  return api.post<Cart>("/carts/clear");
}

export function applyCoupon(code: string): Promise<Cart> {
  return api.post<Cart>("/carts/applyCoupon", { code });
}

export function removeCoupon(): Promise<Cart> {
  return api.delete<Cart>("/carts/removeCoupon");
}
