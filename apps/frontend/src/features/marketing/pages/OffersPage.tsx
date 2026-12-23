import { Tag } from "lucide-react";
import { Link } from "react-router-dom";
import { useCategories, useProducts } from "@/features/catalog/hooks/use-products";
import { getErrorMessage } from "@/shared/api/client";
import type { Discount } from "@/shared/api/types";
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
import { usePublicOffers } from "../hooks/use-public-discounts";
import { describeDiscountScope } from "../utils";

const PAGE_SIZE = 30;

function offerHref(discount: Discount): string {
  if (
    discount.productsApplied.length === 1 &&
    discount.categoriesApplied.length === 0
  ) {
    return `/productos/${discount.productsApplied[0]}`;
  }

  if (
    discount.categoriesApplied.length === 1 &&
    discount.productsApplied.length === 0
  ) {
    return `/?cat=${encodeURIComponent(discount.categoriesApplied[0] ?? "")}#catalogo`;
  }

  return "/#catalogo";
}

export function OffersPage() {
  const offersQuery = usePublicOffers({ page: 1, limit: PAGE_SIZE });
  const categoriesQuery = useCategories();
  const productsQuery = useProducts({ page: 1, limit: 100 });

  const offers = offersQuery.data?.items ?? [];
  const categories = categoriesQuery.data?.items ?? [];
  const products = productsQuery.data?.items ?? [];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title="Ofertas"
        description="Descuentos automáticos que ya se aplican al precio de los productos. No necesitás ingresar ningún código."
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link to="/#catalogo">Ver catálogo</Link>
          </Button>
        }
      />

      <div className="mt-8">
        {offersQuery.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-48 rounded-2xl" />
            ))}
          </div>
        ) : offersQuery.isError ? (
          <ErrorState
            title="No pudimos cargar las ofertas"
            message={getErrorMessage(offersQuery.error)}
            onRetry={() => void offersQuery.refetch()}
          />
        ) : offers.length === 0 ? (
          <EmptyState
            icon={Tag}
            title="No hay ofertas activas"
            description="Cuando haya promociones vigentes van a aparecer acá."
            action={
              <Button asChild>
                <Link to="/">Ir al catálogo</Link>
              </Button>
            }
          />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((offer) => {
              const scope = describeDiscountScope(offer, categories, products);

              return (
                <li key={offer.id}>
                  <Card className="flex h-full flex-col">
                    <CardHeader className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <CardTitle className="text-base">{offer.name}</CardTitle>
                        <Badge variant="success" className="shrink-0">
                          −
                          {formatDiscountValue(offer.type, offer.value)}
                        </Badge>
                      </div>
                      <p className="text-xs text-ink-500">
                        Vigente hasta el {formatDate(offer.dateTo)}
                      </p>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col gap-4">
                      <div className="space-y-1 text-sm text-ink-700">
                        <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
                          Aplica a
                        </p>
                        <p>{scope.join(", ")}</p>
                      </div>
                      <Button
                        asChild
                        variant="secondary"
                        size="sm"
                        className="mt-auto w-fit"
                      >
                        <Link to={offerHref(offer)}>Ver productos</Link>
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
