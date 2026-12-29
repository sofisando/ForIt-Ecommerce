import type { Category } from "@/shared/api/types";
import { getErrorMessage } from "@/shared/api/client";
import { useProducts } from "../hooks/use-products";
import { ProductCarousel } from "./ProductCarousel";

const SECTION_LIMIT = 8;

export function CategoryProductsSection({ category }: { category: Category }) {
  const productsQuery = useProducts({
    categoryId: category.id,
    page: 1,
    limit: SECTION_LIMIT,
  });

  const products = productsQuery.data?.items ?? [];
  const total = productsQuery.data?.total ?? products.length;

  return (
    <ProductCarousel
      title={category.name}
      subtitle={
        productsQuery.data
          ? `${total} ${total === 1 ? "producto" : "productos"}`
          : undefined
      }
      products={products}
      categoryName={category.name}
      viewAll={{
        to: `/?cat=${encodeURIComponent(category.id)}#catalogo`,
        label: "Ver todo",
      }}
      loading={productsQuery.isLoading}
      error={
        productsQuery.isError ? getErrorMessage(productsQuery.error) : null
      }
      onRetry={() => void productsQuery.refetch()}
    />
  );
}
