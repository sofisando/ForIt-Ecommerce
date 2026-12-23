import { Copy, TicketPercent } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useCategories, useProducts } from "@/features/catalog/hooks/use-products";
import { getErrorMessage } from "@/shared/api/client";
import {
  formatDate,
  formatDiscountValue,
} from "@/shared/lib/format";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { EmptyState } from "@/shared/ui/empty-state";
import { ErrorState } from "@/shared/ui/error-state";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { usePublicCoupons } from "../hooks/use-public-discounts";
import { describeDiscountScope } from "../utils";

const PAGE_SIZE = 30;

async function copyCode(code: string) {
  try {
    await navigator.clipboard.writeText(code);
    toast.success(`Código ${code} copiado`);
  } catch {
    toast.error("No se pudo copiar el código. Copialo manualmente.");
  }
}

export function CouponsPage() {
  const couponsQuery = usePublicCoupons({ page: 1, limit: PAGE_SIZE });
  const categoriesQuery = useCategories();
  const productsQuery = useProducts({ page: 1, limit: 100 });

  const coupons = couponsQuery.data?.items ?? [];
  const categories = categoriesQuery.data?.items ?? [];
  const products = productsQuery.data?.items ?? [];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title="Cupones"
        description="Copiá un código y aplicalo en tu carrito antes de finalizar la compra. Se aplica un cupón por pedido sobre el precio con ofertas."
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link to="/carrito">Ir al carrito</Link>
          </Button>
        }
      />

      <div className="mt-8">
        {couponsQuery.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-52 rounded-2xl" />
            ))}
          </div>
        ) : couponsQuery.isError ? (
          <ErrorState
            title="No pudimos cargar los cupones"
            message={getErrorMessage(couponsQuery.error)}
            onRetry={() => void couponsQuery.refetch()}
          />
        ) : coupons.length === 0 ? (
          <EmptyState
            icon={TicketPercent}
            title="No hay cupones disponibles"
            description="Cuando publiquemos cupones nuevos van a aparecer acá."
            action={
              <Button asChild>
                <Link to="/">Ir al catálogo</Link>
              </Button>
            }
          />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {coupons.map((coupon) => {
              const scope = describeDiscountScope(coupon, categories, products);

              return (
                <li key={coupon.id}>
                  <Card className="flex h-full flex-col">
                    <CardHeader className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <CardTitle className="text-base">{coupon.name}</CardTitle>
                        <Badge variant="success" className="shrink-0">
                          −
                          {formatDiscountValue(coupon.type, coupon.value)}
                        </Badge>
                      </div>
                      <p className="text-xs text-ink-500">
                        Vigente hasta el {formatDate(coupon.dateTo)}
                      </p>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col gap-4">
                      <div className="space-y-1 text-sm text-ink-700">
                        <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
                          Aplica a
                        </p>
                        <p>{scope.join(", ")}</p>
                      </div>
                      {coupon.code && (
                        <div className="flex items-center gap-2 rounded-xl border border-dashed border-brand-300 bg-brand-50 px-3 py-2">
                          <code className="min-w-0 flex-1 truncate text-sm font-bold tracking-wide text-brand-700">
                            {coupon.code}
                          </code>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 shrink-0 px-2 text-brand-700 hover:bg-brand-100"
                            onClick={() => void copyCode(coupon.code!)}
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            Copiar
                          </Button>
                        </div>
                      )}
                      <Button
                        asChild
                        variant="secondary"
                        size="sm"
                        className="mt-auto w-fit"
                      >
                        <Link to="/carrito">Usar en el carrito</Link>
                      </Button>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
