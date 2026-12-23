import { Link } from "react-router-dom";
import { formatMoney } from "@/shared/lib/format";
import type { Product } from "@/shared/api/types";
import { Badge } from "@/shared/ui/badge";
import { ProductImage } from "./ProductImage";

interface ProductCardProps {
  product: Product;
  categoryName?: string;
}

export function ProductCard({ product, categoryName }: ProductCardProps) {
  return (
    <Link
      to={`/productos/${product.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:-translate-y-0.5"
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
        {product.stock <= 0 && (
          <Badge variant="danger" className="mt-1 w-fit">
            Sin stock
          </Badge>
        )}
        <p className="mt-auto pt-2 text-base font-bold text-ink-950">
          {formatMoney(product.price)}
        </p>
      </div>
    </Link>
  );
}
