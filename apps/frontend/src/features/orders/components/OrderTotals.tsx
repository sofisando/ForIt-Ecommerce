import type { Order } from "@/shared/api/types";
import { formatMoney } from "@/shared/lib/format";

type OrderTotalsProps = Pick<
  Order,
  | "subtotal"
  | "offerDiscount"
  | "couponDiscount"
  | "couponCode"
  | "coupon"
  | "total"
>;

export function OrderTotals({ order }: { order: OrderTotalsProps }) {
  return (
    <dl className="space-y-2 border-t border-line pt-4 text-sm">
      <div className="flex justify-between">
        <dt className="text-ink-500">Subtotal</dt>
        <dd className="font-medium text-ink-800">
          {formatMoney(order.subtotal)}
        </dd>
      </div>
      {order.offerDiscount > 0 && (
        <div className="flex justify-between text-emerald-700">
          <dt>Descuento por ofertas</dt>
          <dd className="font-medium">−{formatMoney(order.offerDiscount)}</dd>
        </div>
      )}
      {order.couponDiscount > 0 && (
        <div className="flex justify-between gap-3 text-emerald-700">
          <dt>
            Cupón {order.coupon?.code ?? order.couponCode ?? ""}
            {order.coupon?.name ? ` · ${order.coupon.name}` : ""}
          </dt>
          <dd className="shrink-0 font-medium">
            −{formatMoney(order.couponDiscount)}
          </dd>
        </div>
      )}
      <div className="flex items-center justify-between border-t border-line pt-3">
        <dt className="text-base font-semibold text-ink-900">Total</dt>
        <dd className="text-xl font-bold text-ink-950">
          {formatMoney(order.total)}
        </dd>
      </div>
    </dl>
  );
}
