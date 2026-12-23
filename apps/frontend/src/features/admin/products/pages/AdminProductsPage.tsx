import {
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useCategories } from "@/features/catalog/hooks/use-products";
import { ProductImage } from "@/features/catalog/components/ProductImage";
import { getErrorMessage } from "@/shared/api/client";
import type { Product, ProductFilters } from "@/shared/api/types";
import { formatMoney } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { ErrorState } from "@/shared/ui/error-state";
import { Input } from "@/shared/ui/input";
import { Pagination } from "@/shared/ui/pagination";
import { Select } from "@/shared/ui/select";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared/ui/table";
import { useAdminProducts } from "../hooks/use-admin-products";
import { useDeleteProduct } from "../hooks/use-product-mutations";

const PAGE_SIZE = 10;

export function AdminProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoriesQuery = useCategories();
  const deleteProduct = useDeleteProduct();
  const [deleting, setDeleting] = useState<Product | null>(null);

  const pageParam = Number(searchParams.get("page") ?? "1");
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const search = searchParams.get("q")?.trim() ?? "";
  const categoryId = searchParams.get("cat") ?? "";

  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  const filters = useMemo<ProductFilters>(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      categoryId: categoryId || undefined,
    }),
    [page, search, categoryId],
  );

  const productsQuery = useAdminProducts(filters);
  const categories = useMemo(
    () => categoriesQuery.data?.items ?? [],
    [categoriesQuery.data],
  );
  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  const updateParams = useCallback(
    (patch: Record<string, string | undefined>) => {
      const next = new URLSearchParams(searchParams);

      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined || value === "") next.delete(key);
        else next.set(key, value);
      }

      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateParams({ q: searchInput.trim(), page: undefined });
  };

  const handleCategoryChange = (value: string) => {
    updateParams({ cat: value, page: undefined });
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const products = productsQuery.data?.items ?? [];
  const total = productsQuery.data?.total ?? 0;
  const hasFilters = Boolean(search || categoryId);

  const confirmDelete = () => {
    if (!deleting) return;

    deleteProduct.mutate(deleting, {
      onSuccess: () => setDeleting(null),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">
            Productos
          </h1>
          <p className="max-w-2xl text-sm text-ink-500">
            Gestioná el catálogo: creá, editá y eliminá productos.
          </p>
        </div>
        <Button asChild>
          <Link to="/admin/productos/nuevo">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nuevo producto
          </Link>
        </Button>
      </div>

      <form
        onSubmit={handleSearch}
        className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-end"
      >
        <div className="relative flex-1">
          <label htmlFor="admin-products-search" className="sr-only">
            Buscar productos
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <Input
            id="admin-products-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Buscar por nombre o descripción..."
            className="pl-10"
          />
        </div>

        <div className="sm:w-56">
          <label htmlFor="admin-products-category" className="sr-only">
            Filtrar por categoría
          </label>
          <Select
            id="admin-products-category"
            value={categoryId}
            onChange={(event) => handleCategoryChange(event.target.value)}
          >
            <option value="">Todas las categorías</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex gap-2">
          <Button type="submit" variant="secondary">
            Buscar
          </Button>
          {hasFilters && (
            <Button type="button" variant="ghost" onClick={clearFilters}>
              Limpiar
            </Button>
          )}
        </div>
      </form>

      {productsQuery.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : productsQuery.isError ? (
        <ErrorState
          title="No pudimos cargar los productos"
          message={getErrorMessage(productsQuery.error)}
          onRetry={() => void productsQuery.refetch()}
        />
      ) : products.length === 0 ? (
        <EmptyState
          icon={Search}
          title={hasFilters ? "No encontramos productos" : "Todavía no hay productos"}
          description={
            hasFilters
              ? "Probá con otra búsqueda o cambiá la categoría."
              : "Creá el primer producto para empezar a vender."
          }
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                Limpiar filtros
              </Button>
            ) : (
              <Button asChild>
                <Link to="/admin/productos/nuevo">Nuevo producto</Link>
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Producto</TableHeaderCell>
                  <TableHeaderCell>Categoría</TableHeaderCell>
                  <TableHeaderCell className="text-right">Stock</TableHeaderCell>
                  <TableHeaderCell className="text-right">Precio</TableHeaderCell>
                  <TableHeaderCell className="w-px text-right">
                    Acciones
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-ink-100">
                          <ProductImage
                            src={product.imageUrl}
                            alt={product.name}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="line-clamp-1 font-medium text-ink-900">
                            {product.name}
                          </p>
                          <p className="line-clamp-1 text-xs text-ink-500">
                            {product.description}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-ink-600">
                      {categoryNames.get(product.categoryId) ?? "—"}
                    </TableCell>
                    <TableCell
                      className={
                        product.stock > 0
                          ? "text-right font-medium text-ink-700"
                          : "text-right font-medium text-red-600"
                      }
                    >
                      {product.stock}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-ink-900">
                      {formatMoney(product.price)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button asChild variant="ghost" size="sm">
                          <Link
                            to={`/admin/productos/${product.id}/editar`}
                            aria-label={`Editar ${product.name}`}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                            Editar
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => setDeleting(product)}
                          aria-label={`Eliminar ${product.name}`}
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
            {products.map((product) => (
              <li
                key={product.id}
                className="rounded-2xl border border-line bg-surface p-4 shadow-card"
              >
                <div className="flex gap-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-ink-100">
                    <ProductImage src={product.imageUrl} alt={product.name} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold text-ink-900">
                      {product.name}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-500">
                      {categoryNames.get(product.categoryId) ?? "Sin categoría"}{" "}
                      · Stock: {product.stock}
                    </p>
                    <p className="mt-1 text-sm font-bold text-ink-950">
                      {formatMoney(product.price)}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button asChild variant="secondary" size="sm">
                    <Link to={`/admin/productos/${product.id}/editar`}>
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      Editar
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => setDeleting(product)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Eliminar
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          <Pagination
            page={page}
            limit={PAGE_SIZE}
            total={total}
            onPageChange={(nextPage) => {
              updateParams({
                page: nextPage > 1 ? String(nextPage) : undefined,
              });
            }}
          />
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open && !deleteProduct.isPending) setDeleting(null);
        }}
        title="Eliminar producto"
        description={
          deleting
            ? `¿Seguro que querés eliminar “${deleting.name}”? Esta acción no se puede deshacer.`
            : ""
        }
        confirmLabel="Eliminar"
        isPending={deleteProduct.isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
