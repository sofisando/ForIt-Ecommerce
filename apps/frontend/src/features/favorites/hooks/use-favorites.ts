import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/use-auth";
import { getErrorMessage } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import type { Product } from "@/shared/api/types";
import { addFavorite, getFavorites, removeFavorite } from "../api";

interface ToggleFavoriteVariables {
  product: Product;
  isFavorite: boolean;
}

export function useFavorites() {
  const { status, user } = useAuth();

  return useQuery({
    queryKey: queryKeys.favorites,
    queryFn: getFavorites,
    enabled: status === "authenticated" && user?.role === "CLIENT",
    retry: false,
    staleTime: 60_000,
  });
}

export function useToggleFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      product,
      isFavorite,
    }: ToggleFavoriteVariables): Promise<void> => {
      if (isFavorite) {
        await removeFavorite(product.id);
        return;
      }

      await addFavorite(product.id);
    },
    onMutate: async ({ product, isFavorite }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.favorites });
      const previous = queryClient.getQueryData<Product[]>(queryKeys.favorites);

      if (previous) {
        queryClient.setQueryData<Product[]>(
          queryKeys.favorites,
          isFavorite
            ? previous.filter((item) => item.id !== product.id)
            : [product, ...previous.filter((item) => item.id !== product.id)],
        );
      }

      return { previous };
    },
    onError: (
      error,
      _variables,
      context: { previous: Product[] | undefined } | undefined,
    ) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.favorites, context.previous);
      }
      toast.error(getErrorMessage(error));
    },
    onSuccess: (_data, variables) => {
      toast.success(
        variables.isFavorite
          ? "Producto quitado de favoritos"
          : "Producto agregado a favoritos",
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.favorites });
    },
  });
}
