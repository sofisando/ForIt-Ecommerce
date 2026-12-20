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

export function addItem(productId: string, quantity: number): Promise<void> {
  return api.post<void>("/carts/addItem", { productId, quantity });
}
