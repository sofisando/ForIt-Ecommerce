import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useCategories } from "@/features/catalog/hooks/use-products";
import { describeDiscountScope } from "@/features/marketing/utils";
import { getErrorMessage } from "@/shared/api/client";
import type { Discount, DiscountFilters } from "@/shared/api/types";
import {
  formatDateTime,
  formatDiscountValue,
} from "@/shared/lib/format";
import { Badge } from "@/shared/ui/badge";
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
import { useAdminProducts } from "@/features/admin/products/hooks/use-admin-products";
import {
  useAdminDiscounts,
  useDeleteDiscount,
} from "../hooks/use-admin-discounts";

const PAGE_SIZE = 10;

function discountStatus(discount: Discount): {
  label: string;
  variant: "success" | "warning" | "neutral" | "danger";
} {
  if (!discount.active) return { label: "Inactivo", variant: "neutral" };

  const now = Date.now();

  if (new Date(discount.dateFrom).getTime() > now) {
    return { label: "Programado", variant: "warning" };
  }

  if (new Date(discount.dateTo).getTime() < now) {
    return { label: "Vencido", variant: "danger" };
  }

  return { label: "Activo", variant: "success" };
}

export function AdminDiscountsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoriesQuery = useCategories();
  const productsQuery = useAdminProducts({ page: 1, limit: 100 });
  const deleteDiscount = useDeleteDiscount();
  const [deleting, setDeleting] = useState<Discount | null>(null);

  const pageParam = Number(searchParams.get("page") ?? "1");
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const search = searchParams.get("q")?.trim() ?? "";
  const kindParam = searchParams.get("kind") ?? "";
  const kind =
    kindParam === "offer" || kindParam === "coupon" ? kindParam : undefined;

  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  const filters = useMemo<DiscountFilters>(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      kind,
    }),
    [page, search, kind],
  );

  const discountsQuery = useAdminDiscounts(filters);
  const categories = useMemo(
    () => categoriesQuery.data?.items ?? [],
    [categoriesQuery.data],
  );
  const products = useMemo(
    () => productsQuery.data?.items ?? [],
    [productsQuery.data],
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

  const clearFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const discounts = discountsQuery.data?.items ?? [];
  const total = discountsQuery.data?.total ?? 0;
  const hasFilters = Boolean(search || kind);

  const confirmDelete = () => {
    if (!deleting) return;

    deleteDiscount.mutate(deleting.id, {
      onSuccess: () => setDeleting(null),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">
            Descuentos y cupones
          </h1>
          <p className="max-w-2xl text-sm text-ink-500">
            Las ofertas automáticas no tienen código; los cupones se ingresan
            desde el carrito.
          </p>
        </div>
        <Button asChild>
          <Link to="/admin/descuentos/nuevo">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nuevo descuento
          </Link>
        </Button>
      </div>

      <form
        onSubmit={handleSearch}
        className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-end"
      >
        <div className="relative flex-1">
          <label htmlFor="admin-discounts-search" className="sr-only">
            Buscar descuentos
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <Input
            id="admin-discounts-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Buscar por nombre..."
            className="pl-10"
          />
        </div>

        <div className="sm:w-52">
          <label htmlFor="admin-discounts-kind" className="sr-only">
            Filtrar por tipo
          </label>
          <Select
            id="admin-discounts-kind"
            value={kind ?? ""}
            onChange={(event) =>
              updateParams({ kind: event.target.value, page: undefined })
            }
          >
            <option value="">Todos</option>
            <option value="offer">Ofertas automáticas</option>
            <option value="coupon">Cupones</option>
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

      {discountsQuery.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : discountsQuery.isError ? (
        <ErrorState
          title="No pudimos cargar los descuentos"
          message={getErrorMessage(discountsQuery.error)}
          onRetry={() => void discountsQuery.refetch()}
        />
      ) : discounts.length === 0 ? (
        <EmptyState
          icon={Search}
          title={
            hasFilters
              ? "No encontramos descuentos"
              : "Todavía no hay descuentos"
          }
          description={
            hasFilters
              ? "Probá con otra búsqueda o cambiá el filtro."
              : "Creá una oferta automática o un cupón para empezar."
          }
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                Limpiar filtros
              </Button>
            ) : (
              <Button asChild>
                <Link to="/admin/descuentos/nuevo">Nuevo descuento</Link>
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
                  <TableHeaderCell>Nombre</TableHeaderCell>
                  <TableHeaderCell>Tipo</TableHeaderCell>
                  <TableHeaderCell>Alcance</TableHeaderCell>
                  <TableHeaderCell>Vigencia</TableHeaderCell>
                  <TableHeaderCell>Estado</TableHeaderCell>
                  <TableHeaderCell className="w-px text-right">
                    Acciones
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {discounts.map((discount) => {
                  const status = discountStatus(discount);
                  const scope = describeDiscountScope(
                    discount,
                    categories,
                    products,
                  );

                  return (
                    <TableRow key={discount.id}>
                      <TableCell>
                        <p className="font-medium text-ink-900">
                          {discount.name}
                        </p>
                        {discount.code ? (
                          <p className="font-mono text-xs text-brand-700">
                            {discount.code}
                          </p>
                        ) : (
                          <p className="text-xs text-ink-500">Automática</p>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="success">
                          −
                          {formatDiscountValue(discount.type, discount.value)}
                        </Badge>
                        <p className="mt-1 text-xs text-ink-500">
                          {discount.type === "PERCENTAGE"
                            ? "Porcentaje"
                            : "Monto fijo"}
                        </p>
                      </TableCell>
                      <TableCell className="max-w-52 text-xs text-ink-600">
                        {scope.join(", ")}
                      </TableCell>
                      <TableCell className="text-xs text-ink-600">
                        <p>Desde {formatDateTime(discount.dateFrom)}</p>
                        <p>Hasta {formatDateTime(discount.dateTo)}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button asChild variant="ghost" size="sm">
                            <Link
                              to={`/admin/descuentos/${discount.id}/editar`}
                              aria-label={`Editar ${discount.name}`}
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
                            aria-label={`Eliminar ${discount.name}`}
                            onClick={() => setDeleting(discount)}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                            Eliminar
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <ul className="space-y-3 md:hidden">
            {discounts.map((discount) => {
              const status = discountStatus(discount);
              const scope = describeDiscountScope(
                discount,
                categories,
                products,
              );

              return (
                <li
                  key={discount.id}
                  className="rounded-2xl border border-line bg-surface p-4 shadow-card"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-ink-900">
                        {discount.name}
                      </p>
                      <p className="text-xs text-ink-500">
                        {discount.code
                          ? `Cupón ${discount.code}`
                          : "Oferta automática"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="success">
                        −{formatDiscountValue(discount.type, discount.value)}
                      </Badge>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-ink-600">
                    {scope.join(", ")}
                  </p>
                  <p className="mt-1 text-xs text-ink-500">
                    {formatDateTime(discount.dateFrom)} —{" "}
                    {formatDateTime(discount.dateTo)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button asChild variant="secondary" size="sm">
                      <Link to={`/admin/descuentos/${discount.id}/editar`}>
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        Editar
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => setDeleting(discount)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Eliminar
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>

          <Pagination
            page={page}
            limit={PAGE_SIZE}
            total={total}
            onPageChange={(nextPage) =>
              updateParams({
                page: nextPage > 1 ? String(nextPage) : undefined,
              })
            }
          />
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open && !deleteDiscount.isPending) setDeleting(null);
        }}
        title="Eliminar descuento"
        description={
          deleting
            ? `¿Seguro que querés eliminar “${deleting.name}”? Los pedidos ya realizados conservan su descuento guardado.`
            : ""
        }
        confirmLabel="Eliminar"
        isPending={deleteDiscount.isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
