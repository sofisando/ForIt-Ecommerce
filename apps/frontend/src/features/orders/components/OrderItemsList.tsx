import { ProductImage } from "@/features/catalog/components/ProductImage";
import type { OrderItem } from "@/shared/api/types";
import { formatMoney } from "@/shared/lib/format";

export function OrderItemsList({ items }: { items: OrderItem[] }) {
  return (
    <ul className="divide-y divide-line/70 rounded-xl border border-line bg-ink-50/40">
      {items.map((item) => (
        <li
          key={item.productId}
          className="flex items-center gap-3 px-3 py-2.5"
        >
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-ink-100">
            <ProductImage src={item.imageUrl} alt={item.name} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 text-sm font-medium text-ink-900">
              {item.name}
            </p>
            <p className="text-xs text-ink-500">
              {item.quantity} × {formatMoney(item.unitPrice)}
            </p>
          </div>
          <span className="text-sm font-semibold text-ink-900">
            {formatMoney(item.subtotal)}
          </span>
        </li>
      ))}
    </ul>
  );
}
