import { PackageSearch, Sparkles, Store } from "lucide-react";
import { useCallback, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/use-auth";
import { getErrorMessage } from "@/shared/api/client";
import type { ProductFilters } from "@/shared/api/types";
import { STORE_NAME } from "@/shared/config/store";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { ErrorState } from "@/shared/ui/error-state";
import { Pagination } from "@/shared/ui/pagination";
import { CatalogFilters } from "../components/CatalogFilters";
import { CategoryCarousel } from "../components/CategoryCarousel";
import { CategoryProductsSection } from "../components/CategoryProductsSection";
import { ProductCard } from "../components/ProductCard";
import { ProductCarousel } from "../components/ProductCarousel";
import { ProductGridSkeleton } from "../components/ProductGridSkeleton";
import {
  useBestSellers,
  useCategories,
  useProducts,
} from "../hooks/use-products";

const PAGE_SIZE = 12;
const DISCOVERY_PRODUCTS_LIMIT = 100;
const CAROUSEL_LIMIT = 8;

function parsePriceParam(value: string | null): number | undefined {
  if (!value) return undefined;

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0) return undefined;

  return parsed;
}

function parsePriceInput(
  value: string,
): { ok: true; value: number | undefined } | { ok: false } {
  const trimmed = value.trim();

  if (!trimmed) return { ok: true, value: undefined };

  const parsed = Number(trimmed.replace(",", "."));

  if (!Number.isFinite(parsed) || parsed < 0) return { ok: false };

  return { ok: true, value: Math.round(parsed * 100) / 100 };
}

export function CatalogPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const pageParam = Number(searchParams.get("page") ?? "1");
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const search = searchParams.get("q")?.trim() ?? "";
  const categoryId = searchParams.get("cat") ?? "";
  const minPriceRaw = searchParams.get("min") ?? "";
  const maxPriceRaw = searchParams.get("max") ?? "";
  const minPrice = parsePriceParam(minPriceRaw);
  const maxPrice = parsePriceParam(maxPriceRaw);

  const filters = useMemo<ProductFilters>(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      categoryId: categoryId || undefined,
      minPrice,
      maxPrice,
    }),
    [page, search, categoryId, minPrice, maxPrice],
  );

  const hasActiveFilters = Boolean(
    search || categoryId || minPrice !== undefined || maxPrice !== undefined,
  );
  const showDiscovery = !hasActiveFilters;

  const productsQuery = useProducts(filters, { enabled: !showDiscovery });
  const categoriesQuery = useCategories();
  const discoveryProductsQuery = useProducts(
    { page: 1, limit: DISCOVERY_PRODUCTS_LIMIT },
    { enabled: showDiscovery },
  );
  const bestSellersQuery = useBestSellers(CAROUSEL_LIMIT, {
    enabled: showDiscovery,
  });

  const categories = useMemo(
    () => categoriesQuery.data?.items ?? [],
    [categoriesQuery.data],
  );

  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  const offerProducts = useMemo(
    () =>
      (discoveryProductsQuery.data?.items ?? [])
        .filter((product) => product.discount)
        .slice(0, CAROUSEL_LIMIT),
    [discoveryProductsQuery.data],
  );

  const bestSellerProducts = bestSellersQuery.data?.items ?? [];
  const products = productsQuery.data?.items ?? [];
  const total = productsQuery.data?.total ?? 0;
  const activeCategoryName = categoryId
    ? categoryNames.get(categoryId)
    : undefined;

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

  const handlePriceChange = (minRaw: string, maxRaw: string) => {
    const minResult = parsePriceInput(minRaw);
    const maxResult = parsePriceInput(maxRaw);

    if (!minResult.ok || !maxResult.ok) {
      toast.error("Ingresá precios válidos (mayores o iguales a 0).");
      return;
    }

    if (
      minResult.value !== undefined &&
      maxResult.value !== undefined &&
      minResult.value > maxResult.value
    ) {
      toast.error("El precio mínimo no puede ser mayor que el máximo.");
      return;
    }

    updateParams({
      min:
        minResult.value !== undefined ? String(minResult.value) : undefined,
      max:
        maxResult.value !== undefined ? String(maxResult.value) : undefined,
      page: undefined,
    });
  };

  const handlePriceClear = () => {
    updateParams({ min: undefined, max: undefined, page: undefined });
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const handlePageChange = (nextPage: number) => {
    updateParams({ page: nextPage > 1 ? String(nextPage) : undefined });
    document.getElementById("catalogo")?.scrollIntoView({ block: "start" });
  };

  const resultsTitle = search
    ? activeCategoryName
      ? `Resultados para “${search}” en ${activeCategoryName}`
      : `Resultados para “${search}”`
    : activeCategoryName ?? "Catálogo";

  return (
    <div>
      {showDiscovery ? (
        <section className="border-b border-line bg-linear-to-b from-brand-50/70 via-canvas to-canvas">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
              <div className="animate-slide-up space-y-5">
                <Badge variant="brand">
                  <Sparkles className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Catálogo online
                </Badge>
                <h1 className="max-w-xl text-balance text-4xl font-bold leading-[1.1] tracking-tight text-ink-950 sm:text-5xl">
                  Encontrá lo que buscás, sin vueltas.
                </h1>
                <p className="max-w-lg text-base leading-relaxed text-ink-600 sm:text-lg">
                  Explorá todas las categorías, compará opciones y armá tu
                  carrito en pocos pasos.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button asChild size="lg">
                    <a href="#explorar-categorias">Ver productos</a>
                  </Button>
                  {user?.role === "CLIENT" && (
                    <Button asChild size="lg" variant="secondary">
                      <Link to="/carrito">Ir al carrito</Link>
                    </Button>
                  )}
                  {user?.role === "ADMIN" && (
                    <Button asChild size="lg" variant="secondary">
                      <Link to="/admin">Ir al panel</Link>
                    </Button>
                  )}
                </div>
              </div>

              <div className="relative hidden lg:block" aria-hidden="true">
                <div className="overflow-hidden rounded-[2rem] border border-line bg-surface p-2 shadow-card">
                  <div className="relative overflow-hidden rounded-[1.6rem] bg-linear-to-br from-brand-600 via-brand-700 to-brand-950 p-8 text-white">
                    <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-brand-400/30 blur-2xl" />
                    <div className="pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 rounded-full bg-amber-300/20 blur-2xl" />
                    <div className="relative flex min-h-72 flex-col justify-between">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-200">
                          {STORE_NAME}
                        </span>
                        <Store className="h-5 w-5 text-brand-200" />
                      </div>
                      <div className="space-y-2">
                        <p className="text-3xl font-black leading-tight tracking-tight">
                          Tu próxima compra empieza acá.
                        </p>
                        <p className="text-sm text-brand-100">
                          Catálogo simple, carrito guardado y acceso seguro.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="border-b border-line bg-linear-to-b from-brand-50/70 via-canvas to-canvas">
          <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
              Catálogo
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">
              {resultsTitle}
            </h1>
            <p className="mt-1 text-sm text-ink-500">
              Ajustá el precio desde los filtros para acotar los resultados.
            </p>
          </div>
        </section>
      )}

      {showDiscovery && (
        <div className="mx-auto w-full max-w-6xl space-y-10 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <CategoryCarousel categories={categories} />

          <ProductCarousel
            title="Ofertas"
            subtitle="Descuentos activos que ya se aplican al precio."
            products={offerProducts}
            categoryNames={categoryNames}
            viewAll={{ to: "/ofertas", label: "Ver ofertas" }}
            loading={discoveryProductsQuery.isLoading}
            error={
              discoveryProductsQuery.isError
                ? getErrorMessage(discoveryProductsQuery.error)
                : null
            }
            onRetry={() => void discoveryProductsQuery.refetch()}
          />

          <ProductCarousel
            title="Lo más vendido"
            subtitle="Los productos que más se compraron."
            products={bestSellerProducts}
            categoryNames={categoryNames}
            loading={bestSellersQuery.isLoading}
            error={
              bestSellersQuery.isError
                ? getErrorMessage(bestSellersQuery.error)
                : null
            }
            onRetry={() => void bestSellersQuery.refetch()}
          />

          {categories.length > 0 && (
            <section
              aria-labelledby="explorar-categorias"
              className="space-y-6"
            >
              <div>
                <h2
                  id="explorar-categorias"
                  className="text-2xl font-bold tracking-tight text-ink-950"
                >
                  Explorá por categoría
                </h2>
                <p className="mt-1 text-sm text-ink-500">
                  Secciones con productos agrupados por tipo.
                </p>
              </div>

              <div className="space-y-10">
                {categories.map((category) => (
                  <CategoryProductsSection
                    key={category.id}
                    category={category}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {!showDiscovery && (
        <section
          id="catalogo"
          className="mx-auto w-full max-w-6xl scroll-mt-28 px-4 py-10 sm:px-6 sm:py-12 lg:scroll-mt-32 lg:px-8"
        >
        <div className="space-y-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-ink-950">
                Catálogo
              </h2>
              <p className="mt-1 text-sm text-ink-500">
                {productsQuery.data
                  ? `${total} ${total === 1 ? "producto" : "productos"} disponibles`
                  : "Explorá nuestros productos"}
              </p>
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Limpiar filtros
              </Button>
            )}
          </div>

          <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
            <CatalogFilters
              minPrice={minPriceRaw}
              maxPrice={maxPriceRaw}
              onPriceChange={handlePriceChange}
              onPriceClear={handlePriceClear}
            />

            <div className="space-y-6">
              {productsQuery.isLoading ? (
                <ProductGridSkeleton />
              ) : productsQuery.isError ? (
                <ErrorState
                  title="No pudimos cargar el catálogo"
                  message={getErrorMessage(productsQuery.error)}
                  onRetry={() => void productsQuery.refetch()}
                />
              ) : products.length === 0 ? (
                <EmptyState
                  icon={PackageSearch}
                  title="No encontramos productos"
                  description="Probá con otra búsqueda, cambiá de categoría o ajustá el rango de precios."
                  action={
                    <Button variant="secondary" onClick={clearFilters}>
                      Limpiar filtros
                    </Button>
                  }
                />
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {products.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        categoryName={categoryNames.get(product.categoryId)}
                      />
                    ))}
                  </div>
                  <Pagination
                    page={page}
                    limit={PAGE_SIZE}
                    total={total}
                    onPageChange={handlePageChange}
                  />
                </>
              )}
            </div>
          </div>
        </div>
        </section>
      )}
    </div>
  );
}
