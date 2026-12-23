import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import type {
  CreateDiscountInput,
  DiscountFilters,
  UpdateDiscountInput,
} from "@/shared/api/types";
import {
  createDiscount,
  deleteDiscount,
  getAdminDiscount,
  getAdminDiscounts,
  updateDiscount,
} from "../api";

export function useAdminDiscounts(filters: DiscountFilters) {
  return useQuery({
    queryKey: queryKeys.adminDiscounts(filters),
    queryFn: () => getAdminDiscounts(filters),
    placeholderData: keepPreviousData,
  });
}

export function useAdminDiscount(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.adminDiscount(id ?? ""),
    queryFn: () => getAdminDiscount(id ?? ""),
    enabled: Boolean(id),
    retry: false,
  });
}

function useInvalidateDiscounts() {
  const queryClient = useQueryClient();

  return () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "discounts"] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "discount"] });
    void queryClient.invalidateQueries({ queryKey: ["discounts"] });
    void queryClient.invalidateQueries({ queryKey: ["products"] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    void queryClient.invalidateQueries({ queryKey: ["product"] });
    void queryClient.invalidateQueries({ queryKey: ["cart"] });
  };
}

export function useCreateDiscount() {
  const invalidate = useInvalidateDiscounts();

  return useMutation({
    mutationFn: (input: CreateDiscountInput) => createDiscount(input),
    onSuccess: () => {
      invalidate();
      toast.success("Descuento creado");
    },
  });
}

export function useUpdateDiscount() {
  const invalidate = useInvalidateDiscounts();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateDiscountInput;
    }) => updateDiscount(id, input),
    onSuccess: () => {
      invalidate();
      toast.success("Descuento actualizado");
    },
  });
}

export function useDeleteDiscount() {
  const invalidate = useInvalidateDiscounts();

  return useMutation({
    mutationFn: (id: string) => deleteDiscount(id),
    onSuccess: () => {
      invalidate();
      toast.success("Descuento eliminado");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}
