import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import type { OrderFilters, OrderState } from "@/shared/api/types";
import { getAdminOrders, getMyOrders, updateOrderState } from "../api";

export function useMyOrders(filters: OrderFilters = {}) {
  return useQuery({
    queryKey: queryKeys.myOrders(filters),
    queryFn: () => getMyOrders(filters),
    placeholderData: keepPreviousData,
  });
}

export function useAdminOrders(filters: OrderFilters = {}) {
  return useQuery({
    queryKey: queryKeys.adminOrders(filters),
    queryFn: () => getAdminOrders(filters),
    placeholderData: keepPreviousData,
  });
}

export function useUpdateOrderState() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, state }: { id: string; state: OrderState }) =>
      updateOrderState(id, state),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      void queryClient.invalidateQueries({ queryKey: ["product"] });
      toast.success("Estado del pedido actualizado");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}
