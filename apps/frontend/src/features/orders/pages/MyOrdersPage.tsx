import { ClipboardList } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { getErrorMessage } from "@/shared/api/client";
import { formatDate, formatMoney } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader } from "@/shared/ui/card";
import { EmptyState } from "@/shared/ui/empty-state";
import { ErrorState } from "@/shared/ui/error-state";
import { PageHeader } from "@/shared/ui/page-header";
import { Pagination } from "@/shared/ui/pagination";
import { Skeleton } from "@/shared/ui/skeleton";
import { OrderItemsList } from "../components/OrderItemsList";
import { useMyOrders } from "../hooks/use-orders";
import { ORDER_STATE_BADGE, ORDER_STATE_LABELS } from "../order-status";

const PAGE_SIZE = 5;

export function MyOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const pageParam = Number(searchParams.get("page") ?? "1");
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;

  const ordersQuery = useMyOrders({ page, limit: PAGE_SIZE });
  const orders = ordersQuery.data?.items ?? [];
  const total = ordersQuery.data?.total ?? 0;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title="Mis pedidos"
        description="Revisá el estado y el detalle de tus compras."
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link to="/">Seguir comprando</Link>
          </Button>
        }
      />

      <div className="mt-8">
        {ordersQuery.isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, index) => (
              <Skeleton key={index} className="h-52 rounded-2xl" />
            ))}
          </div>
        ) : ordersQuery.isError ? (
          <ErrorState
            title="No pudimos cargar tus pedidos"
            message={getErrorMessage(ordersQuery.error)}
            onRetry={() => void ordersQuery.refetch()}
          />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Todavía no tenés pedidos"
            description="Cuando finalices una compra, el pedido va a aparecer acá."
            action={
              <Button asChild>
                <Link to="/">Ver catálogo</Link>
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Card key={order.id}>
                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-ink-900">
                      Pedido #{order.id.slice(0, 8)}
                    </p>
                    <p className="text-xs text-ink-500">
                      {formatDate(order.date)} · {order.items.length}{" "}
                      {order.items.length === 1 ? "producto" : "productos"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={ORDER_STATE_BADGE[order.state]}>
                      {ORDER_STATE_LABELS[order.state]}
                    </Badge>
                    <span className="text-base font-bold text-ink-950">
                      {formatMoney(order.total)}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <OrderItemsList items={order.items} />
                  <div className="flex justify-end">
                    <Button asChild variant="secondary" size="sm">
                      <Link to={`/mis-pedidos/${order.id}`}>Ver detalle</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}

            <Pagination
              page={page}
              limit={PAGE_SIZE}
              total={total}
              onPageChange={(nextPage) => {
                const next = new URLSearchParams(searchParams);
                if (nextPage > 1) next.set("page", String(nextPage));
                else next.delete("page");
                setSearchParams(next, { replace: true });
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
