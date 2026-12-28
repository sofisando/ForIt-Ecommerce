import { ArrowLeft, PackageX, Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AddToCartButton } from "@/features/cart/components/AddToCartButton";
import { FavoriteButton } from "@/features/favorites/components/FavoriteButton";
import { useAuth } from "@/features/auth/use-auth";
import { ApiError, getErrorMessage } from "@/shared/api/client";
import { formatDiscountValue, formatMoney } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { ErrorState } from "@/shared/ui/error-state";
import { Skeleton } from "@/shared/ui/skeleton";
import { ProductImage } from "../components/ProductImage";
import { useCategories, useProduct } from "../hooks/use-products";

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const productQuery = useProduct(id);
  const categoriesQuery = useCategories();
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const variants = productQuery.data?.variants ?? [];

    if (variants.length === 0) {
      setSelectedVariantId(null);
      return;
    }

    setSelectedVariantId((current) => {
      if (current && variants.some((variant) => variant.id === current)) {
        return current;
      }

      const preferred =
        variants.find((variant) => variant.stock > 0) ?? variants[0];
      return preferred?.id ?? null;
    });
  }, [productQuery.data]);

  const backLink = (
    <Link
      to="/"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 transition-colors hover:text-ink-900"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Volver al catálogo
    </Link>
  );

  if (productQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {backLink}
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <Skeleton className="aspect-square w-full rounded-3xl" />
          <div className="space-y-4">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-9 w-4/5" />
            <Skeleton className="h-8 w-36" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-48 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (productQuery.isError) {
    const notFound =
      productQuery.error instanceof ApiError && productQuery.error.status === 404;

    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        {backLink}
        <div className="mt-6">
          {notFound ? (
            <EmptyState
              icon={PackageX}
              title="Producto no encontrado"
              description="Puede que se haya eliminado o que el enlace no sea correcto."
              action={
                <Button asChild>
                  <Link to="/">Ver catálogo</Link>
                </Button>
              }
            />
          ) : (
            <ErrorState
              title="No pudimos cargar el producto"
              message={getErrorMessage(productQuery.error)}
              onRetry={() => void productQuery.refetch()}
            />
          )}
        </div>
      </div>
    );
  }

  if (!productQuery.data) return null;

  const product = productQuery.data;
  const categoryName = categoriesQuery.data?.items.find(
    (category) => category.id === product.categoryId,
  )?.name;
  const isAdmin = user?.role === "ADMIN";
  const variants = product.variants ?? [];
  const selectedVariant =
    variants.find((variant) => variant.id === selectedVariantId) ??
    variants[0] ??
    null;
  const displayPrice = selectedVariant
    ? selectedVariant.finalPrice
    : product.finalPrice ?? product.price;
  const originalPrice = selectedVariant
    ? selectedVariant.price ?? product.price
    : product.price;
  const displayDiscount = selectedVariant
    ? selectedVariant.discount
    : product.discount;
  const displayStock = selectedVariant
    ? selectedVariant.stock
    : product.stock;
  const displayImageUrl = selectedVariant?.imageUrl || product.imageUrl;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {backLink}

      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="overflow-hidden rounded-3xl border border-line bg-surface p-2 shadow-card">
          <div className="aspect-square overflow-hidden rounded-[1.25rem] bg-ink-100">
            <ProductImage
              src={displayImageUrl}
              alt={
                selectedVariant?.imageUrl
                  ? `${product.name} - ${selectedVariant.name}`
                  : product.name
              }
            />
          </div>
        </div>

        <div className="flex flex-col">
          {categoryName && (
            <Badge variant="brand" className="w-fit">
              {categoryName}
            </Badge>
          )}
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">
            {product.name}
          </h1>
          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <p className="text-3xl font-bold text-ink-950">
              {formatMoney(displayPrice)}
            </p>
            {displayDiscount && (
              <>
                {originalPrice > displayPrice && (
                  <p className="text-lg font-medium text-ink-400 line-through">
                    {formatMoney(originalPrice)}
                  </p>
                )}
                <Badge variant="success">
                  −
                  {formatDiscountValue(
                    displayDiscount.type,
                    displayDiscount.value,
                  )}
                  {" · "}
                  {displayDiscount.name}
                </Badge>
              </>
            )}
          </div>
          {displayStock > 0 ? (
            <p className="mt-1 text-sm text-ink-500">
              Stock disponible: {displayStock}
            </p>
          ) : (
            <Badge variant="danger" className="mt-2 w-fit">
              Sin stock
            </Badge>
          )}

          {variants.length > 0 && (
            <div className="mt-6">
              <p
                id="variant-selector-label"
                className="text-sm font-semibold text-ink-800"
              >
                Elegí una opción
              </p>
              <div
                role="radiogroup"
                aria-labelledby="variant-selector-label"
                className="mt-2 flex flex-wrap gap-2"
              >
                {variants.map((variant) => {
                  const isSelected = selectedVariant?.id === variant.id;
                  const outOfStock = variant.stock <= 0;

                  return (
                    <button
                      key={variant.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={outOfStock}
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:cursor-not-allowed disabled:opacity-50 ${
                        isSelected
                          ? "border-brand-600 bg-brand-50 text-brand-800"
                          : "border-line bg-surface text-ink-700 hover:border-ink-300"
                      }`}
                    >
                      <span>{variant.name}</span>
                      <span className="ml-1.5 text-xs font-normal text-ink-500">
                        {outOfStock
                          ? "Sin stock"
                          : formatMoney(variant.finalPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-6 border-t border-line pt-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-400">
              Descripción
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-600 sm:text-base">
              {product.description}
            </p>
          </div>

          <div className="mt-8">
            {isAdmin ? (
              <div className="space-y-3 rounded-2xl border border-line bg-surface p-4">
                <Badge variant="warning">Vista de administrador</Badge>
                <div className="flex flex-wrap gap-2">
                  <Button asChild>
                    <Link to={`/admin/productos/${product.id}/editar`}>
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      Editar producto
                    </Link>
                  </Button>
                  <Button asChild variant="secondary">
                    <Link to="/admin/productos">Ir a productos</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <AddToCartButton
                    productId={product.id}
                    variantId={selectedVariant?.id ?? null}
                    stock={displayStock}
                  />
                  <FavoriteButton product={product} variant="button" />
                </div>
                <p className="text-xs text-ink-500">
                  El carrito y tus favoritos quedan guardados en tu cuenta.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
