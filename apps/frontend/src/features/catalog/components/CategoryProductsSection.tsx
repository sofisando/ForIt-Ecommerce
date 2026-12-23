import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { Category } from "@/shared/api/types";
import { getErrorMessage } from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { useProducts } from "../hooks/use-products";
import { ProductCard } from "./ProductCard";

const SECTION_LIMIT = 4;

function SectionSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: SECTION_LIMIT }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-2xl border border-line bg-surface"
        >
          <Skeleton className="aspect-square rounded-none" />
          <div className="space-y-2 p-4">
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-5 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CategoryProductsSection({ category }: { category: Category }) {
  const productsQuery = useProducts({
    categoryId: category.id,
    page: 1,
    limit: SECTION_LIMIT,
  });

  if (productsQuery.isError) {
    return (
      <section className="space-y-3">
        <h2 className="text-xl font-bold tracking-tight text-ink-950">
          {category.name}
        </h2>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink-500">
          <span>{getErrorMessage(productsQuery.error)}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void productsQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      </section>
    );
  }

  const products = productsQuery.data?.items ?? [];

  if (!productsQuery.isLoading && products.length === 0) return null;

  const total = productsQuery.data?.total ?? products.length;

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink-950">
            {category.name}
          </h2>
          {productsQuery.data && (
            <p className="mt-0.5 text-sm text-ink-500">
              {total} {total === 1 ? "producto" : "productos"}
            </p>
          )}
        </div>
        <Button asChild variant="ghost" size="sm" className="gap-1.5">
          <Link
            to={`/?cat=${encodeURIComponent(category.id)}#catalogo`}
            aria-label={`Ver todos los productos de ${category.name}`}
          >
            Ver todo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      {productsQuery.isLoading ? (
        <SectionSkeleton />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              categoryName={category.name}
            />
          ))}
        </div>
      )}
    </section>
  );
}
