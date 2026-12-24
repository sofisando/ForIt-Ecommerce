import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { ProductCard } from "@/features/catalog/components/ProductCard";
import { useCategories } from "@/features/catalog/hooks/use-products";
import { getErrorMessage } from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { ErrorState } from "@/shared/ui/error-state";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { useFavorites } from "../hooks/use-favorites";

export function FavoritesPage() {
  const favoritesQuery = useFavorites();
  const categoriesQuery = useCategories();
  const categoryNames = new Map(
    (categoriesQuery.data?.items ?? []).map((category) => [
      category.id,
      category.name,
    ]),
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title="Mis favoritos"
        description="Los productos que guardaste para volver a encontrarlos fácilmente."
      />

      <div className="mt-8">
        {favoritesQuery.isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-80 rounded-2xl" />
            ))}
          </div>
        ) : favoritesQuery.isError ? (
          <ErrorState
            title="No pudimos cargar tus favoritos"
            message={getErrorMessage(favoritesQuery.error)}
            onRetry={() => void favoritesQuery.refetch()}
          />
        ) : !favoritesQuery.data || favoritesQuery.data.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Todavía no tenés favoritos"
            description="Tocá el corazón en un producto para guardarlo acá."
            action={
              <Button asChild>
                <Link to="/">Ver catálogo</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {favoritesQuery.data.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryName={categoryNames.get(product.categoryId)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
