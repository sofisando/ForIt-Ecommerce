import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  ApiError,
  getErrorMessage,
  getFieldErrors,
} from "@/shared/api/client";
import type { Category } from "@/shared/api/types";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Field } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import {
  useCreateCategory,
  useUpdateCategory,
} from "../hooks/use-admin-categories";
import { categorySchema, type CategoryFormValues } from "../schemas";

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
}

export function CategoryFormDialog({
  open,
  onOpenChange,
  category,
}: CategoryFormDialogProps) {
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const isEditing = Boolean(category);
  const isPending = createCategory.isPending || updateCategory.isPending;

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    reset,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "" },
  });

  useEffect(() => {
    if (!open) return;

    clearErrors("root");
    reset({ name: category?.name ?? "" });
  }, [open, category, reset, clearErrors]);

  const onSubmit = handleSubmit(async (values) => {
    clearErrors("root");

    try {
      if (category) {
        await updateCategory.mutateAsync({
          id: category.id,
          name: values.name.trim(),
        });
      } else {
        await createCategory.mutateAsync(values.name.trim());
      }

      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setError("name", {
          message: "Ya existe una categoría con ese nombre",
        });
        return;
      }

      const serverErrors = getFieldErrors(error);

      if (serverErrors.name) {
        setError("name", { type: "server", message: serverErrors.name });
        return;
      }

      setError("root", { message: getErrorMessage(error) });
    }
  });

  const rootError = errors.root?.message;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isPending) onOpenChange(next);
      }}
    >
      <DialogContent>
        <div className="space-y-1 pr-6">
          <DialogTitle>
            {isEditing ? "Editar categoría" : "Nueva categoría"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Cambiá el nombre de la categoría."
              : "Se va a usar para agrupar productos en el catálogo."}
          </DialogDescription>
        </div>

        <form className="mt-5 space-y-4" onSubmit={onSubmit} noValidate>
          {rootError && (
            <div
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              role="alert"
            >
              {rootError}
            </div>
          )}

          <Field
            label="Nombre"
            htmlFor="category-name"
            error={errors.name?.message}
            required
          >
            <Input
              id="category-name"
              type="text"
              autoFocus
              maxLength={100}
              placeholder="Ej.: Notebooks"
              {...register("name")}
            />
          </Field>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? "Guardando..."
                : isEditing
                  ? "Guardar cambios"
                  : "Crear categoría"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
