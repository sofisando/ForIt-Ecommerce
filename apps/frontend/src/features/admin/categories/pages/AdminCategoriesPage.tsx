import { Pencil, Tags, Trash2 } from "lucide-react";
import { useState } from "react";
import { getErrorMessage } from "@/shared/api/client";
import type { Category } from "@/shared/api/types";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { ErrorState } from "@/shared/ui/error-state";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared/ui/table";
import { CategoryFormDialog } from "../components/CategoryFormDialog";
import {
  useAdminCategories,
  useDeleteCategory,
} from "../hooks/use-admin-categories";

export function AdminCategoriesPage() {
  const categoriesQuery = useAdminCategories();
  const deleteCategory = useDeleteCategory();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!deleting) return;

    deleteCategory.mutate(deleting.id, {
      onSuccess: () => setDeleting(null),
    });
  };

  const categories = categoriesQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">
            Categorías
          </h1>
          <p className="max-w-2xl text-sm text-ink-500">
            Creá, editá y eliminá categorías del catálogo.
          </p>
        </div>
        <Button onClick={openCreate}>Nueva categoría</Button>
      </div>

      {categoriesQuery.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-14 rounded-xl" />
          ))}
        </div>
      ) : categoriesQuery.isError ? (
        <ErrorState
          title="No pudimos cargar las categorías"
          message={getErrorMessage(categoriesQuery.error)}
          onRetry={() => void categoriesQuery.refetch()}
        />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={Tags}
          title="Todavía no hay categorías"
          description="Creá la primera categoría para organizar los productos."
          action={<Button onClick={openCreate}>Nueva categoría</Button>}
        />
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Nombre</TableHeaderCell>
                  <TableHeaderCell className="w-px text-right">
                    Acciones
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {categories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell className="font-medium text-ink-900">
                      {category.name}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(category)}
                          aria-label={`Editar ${category.name}`}
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                          Editar
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => setDeleting(category)}
                          aria-label={`Eliminar ${category.name}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          Eliminar
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="space-y-3 md:hidden">
            {categories.map((category) => (
              <li
                key={category.id}
                className="rounded-2xl border border-line bg-surface p-4 shadow-card"
              >
                <p className="font-semibold text-ink-900">{category.name}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => openEdit(category)}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Editar
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => setDeleting(category)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Eliminar
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <CategoryFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        category={editing}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open && !deleteCategory.isPending) setDeleting(null);
        }}
        title="Eliminar categoría"
        description={
          deleting
            ? `¿Seguro que querés eliminar “${deleting.name}”? Esta acción no se puede deshacer.`
            : ""
        }
        confirmLabel="Eliminar"
        isPending={deleteCategory.isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
