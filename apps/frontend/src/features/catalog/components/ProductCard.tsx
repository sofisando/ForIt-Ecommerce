import { Link } from "react-router-dom";
import { FavoriteButton } from "@/features/favorites/components/FavoriteButton";
import { formatDiscountValue, formatMoney } from "@/shared/lib/format";
import type { Product } from "@/shared/api/types";
import { Badge } from "@/shared/ui/badge";
import { ProductImage } from "./ProductImage";

interface ProductCardProps {
  product: Product;
  categoryName?: string;
}

export function ProductCard({ product, categoryName }: ProductCardProps) {
  const hasVariants = (product.variants?.length ?? 0) > 0;

  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-within:-translate-y-0.5">
      <FavoriteButton
        product={product}
        className="absolute right-3 top-3 z-10"
      />
      <Link
        to={`/productos/${product.id}`}
        className="flex flex-1 flex-col focus-visible:outline-none"
      >
        <div className="aspect-square overflow-hidden bg-ink-100">
          <ProductImage
            src={product.imageUrl}
            alt={product.name}
            className="transition duration-300 group-hover:scale-[1.03]"
          />
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          {categoryName && (
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
              {categoryName}
            </p>
          )}
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-ink-900">
            {product.name}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {product.stock <= 0 && <Badge variant="danger">Sin stock</Badge>}
            {product.discount && (
              <Badge variant="success">
                −{formatDiscountValue(product.discount.type, product.discount.value)}
              </Badge>
            )}
          </div>
          <div className="mt-auto flex flex-wrap items-baseline gap-2 pt-2">
            <p className="text-base font-bold text-ink-950">
              {hasVariants ? "Desde " : ""}
              {formatMoney(product.finalPrice ?? product.price)}
            </p>
            {!hasVariants && product.discount && (
              <p className="text-xs font-medium text-ink-400 line-through">
                {formatMoney(product.price)}
              </p>
            )}
          </div>
        </div>
      </Link>
    </div>
  );
}
