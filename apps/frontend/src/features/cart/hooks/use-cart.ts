import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, getErrorMessage } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import { useAuth } from "@/features/auth/use-auth";
import { checkout } from "@/features/orders/api";
import {
  addItem,
  applyCoupon,
  clearCart,
  createCart,
  getCart,
  removeCoupon,
  removeItem,
  updateItem,
} from "../api";

export function useCart() {
  const { status, user } = useAuth();

  return useQuery({
    queryKey: queryKeys.cart,
    queryFn: getCart,
    enabled: status === "authenticated" && user?.role === "CLIENT",
    retry: false,
    staleTime: 15_000,
  });
}

export function useAddToCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      productId,
      quantity = 1,
      variantId = null,
    }: {
      productId: string;
      quantity?: number;
      variantId?: string | null;
    }) => {
      try {
        await createCart();
      } catch (error) {
        // 409 = el usuario ya tiene carrito; seguimos agregando el ítem.
        if (!(error instanceof ApiError && error.status === 409)) {
          throw error;
        }
      }

      return addItem(productId, quantity, variantId);
    },
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
      toast.success("Producto agregado al carrito");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useUpdateCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      productId,
      quantity,
      variantId,
    }: {
      productId: string;
      quantity: number;
      variantId?: string | null;
    }) => updateItem(productId, quantity, variantId),
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
    },
    onError: (error) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      toast.error(getErrorMessage(error));
    },
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      productId,
      variantId,
    }: {
      productId: string;
      variantId?: string | null;
    }) => removeItem(productId, variantId),
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
      toast.success("Producto eliminado del carrito");
    },
    onError: (error) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      toast.error(getErrorMessage(error));
    },
  });
}

export function useClearCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: clearCart,
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
      toast.success("Carrito vaciado");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useApplyCoupon() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (code: string) => applyCoupon(code),
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
      toast.success("Cupón aplicado");
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
    },
  });
}

export function useRemoveCoupon() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeCoupon,
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
      toast.success("Cupón quitado");
    },
    onError: (error) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      toast.error(getErrorMessage(error));
    },
  });
}

export function useCheckout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: checkout,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      void queryClient.invalidateQueries({ queryKey: ["product"] });
      toast.success("Pedido confirmado");
    },
    onError: (error) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      toast.error(getErrorMessage(error));
    },
  });
}
