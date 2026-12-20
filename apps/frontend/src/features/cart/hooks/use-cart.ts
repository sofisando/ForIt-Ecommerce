import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, getErrorMessage } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import { useAuth } from "@/features/auth/use-auth";
import { addItem, createCart, getCart } from "../api";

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
    mutationFn: async (productId: string) => {
      try {
        await createCart();
      } catch (error) {
        // 409 = el usuario ya tiene carrito; seguimos agregando el ítem.
        if (!(error instanceof ApiError && error.status === 409)) {
          throw error;
        }
      }

      await addItem(productId, 1);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      toast.success("Producto agregado al carrito");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}
