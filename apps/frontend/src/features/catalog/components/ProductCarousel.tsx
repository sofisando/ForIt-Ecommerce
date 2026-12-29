import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { Product } from "@/shared/api/types";
import { Button } from "@/shared/ui/button";
import { HorizontalCarousel } from "@/shared/ui/carousel";
import { Skeleton } from "@/shared/ui/skeleton";
import { ProductCard } from "./ProductCard";

interface ProductCarouselProps {
  title: string;
  subtitle?: string;
  products: Product[];
  viewAll?: { to: string; label: string };
  categoryName?: string;
  categoryNames?: Map<string, string>;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

function CarouselSkeleton() {
  return (
    <div className="no-scrollbar flex gap-4 overflow-hidden pb-2">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="w-52 shrink-0 overflow-hidden rounded-2xl border border-line bg-surface sm:w-60"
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

export function ProductCarousel({
  title,
  subtitle,
  products,
  viewAll,
  categoryName,
  categoryNames,
  loading = false,
  error = null,
  onRetry,
}: ProductCarouselProps) {
  if (!loading && !error && products.length === 0) return null;

  return (
    <section aria-label={title} className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink-950">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-sm text-ink-500">{subtitle}</p>}
        </div>
        {viewAll && (
          <Button asChild variant="ghost" size="sm" className="gap-1.5">
            <Link to={viewAll.to}>
              {viewAll.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        )}
      </div>

      {loading ? (
        <CarouselSkeleton />
      ) : error ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink-500">
          <span>{error}</span>
          {onRetry && (
            <Button variant="ghost" size="sm" onClick={onRetry}>
              Reintentar
            </Button>
          )}
        </div>
      ) : (
        <HorizontalCarousel ariaLabel={title}>
          {products.map((product) => (
            <div
              key={product.id}
              className="w-52 shrink-0 snap-start sm:w-60"
            >
              <ProductCard
                product={product}
                categoryName={
                  categoryName ?? categoryNames?.get(product.categoryId)
                }
              />
            </div>
          ))}
        </HorizontalCarousel>
      )}
    </section>
  );
}
