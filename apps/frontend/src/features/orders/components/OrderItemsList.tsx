import { ProductImage } from "@/features/catalog/components/ProductImage";
import type { OrderItem } from "@/shared/api/types";
import { formatMoney } from "@/shared/lib/format";

export function OrderItemsList({ items }: { items: OrderItem[] }) {
  return (
    <ul className="divide-y divide-line/70 rounded-xl border border-line bg-ink-50/40">
      {items.map((item) => {
        const hasDiscount =
          item.discount > 0 ||
          (item.discountApplied && item.discountApplied.amount > 0);

        return (
          <li
            key={`${item.productId}:${item.variant?.id ?? ""}`}
            className="flex items-center gap-3 px-3 py-2.5"
          >
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-ink-100">
              <ProductImage src={item.imageUrl} alt={item.name} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 text-sm font-medium text-ink-900">
                {item.name}
                {item.variant && (
                  <span className="font-normal text-ink-500">
                    {" "}
                    · {item.variant.name}
                  </span>
                )}
              </p>
              <p className="text-xs text-ink-500">
                {item.quantity} ×{" "}
                {hasDiscount ? (
                  <>
                    <span className="line-through">
                      {formatMoney(item.originalUnitPrice)}
                    </span>{" "}
                    <span className="font-medium text-ink-700">
                      {formatMoney(item.unitPrice)}
                    </span>
                  </>
                ) : (
                  formatMoney(item.unitPrice)
                )}
              </p>
              {item.discountApplied && item.discountApplied.amount > 0 && (
                <p className="text-xs font-medium text-emerald-700">
                  {item.discountApplied.name}: −
                  {formatMoney(item.discountApplied.amount)}
                </p>
              )}
            </div>
            <span className="text-sm font-semibold text-ink-900">
              {formatMoney(item.subtotal)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
