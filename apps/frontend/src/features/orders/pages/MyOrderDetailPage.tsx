import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ApiError, getErrorMessage } from "@/shared/api/client";
import { formatDate, formatMoney } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { ErrorState } from "@/shared/ui/error-state";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { OrderItemsList } from "../components/OrderItemsList";
import { useOrder } from "../hooks/use-orders";
import { ORDER_STATE_BADGE, ORDER_STATE_LABELS } from "../order-status";

export function MyOrderDetailPage() {
  const { id = "" } = useParams<{ id: string }>();
  const orderQuery = useOrder(id);
  const order = orderQuery.data;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Button asChild variant="ghost" size="sm" className="-ml-3 mb-2">
        <Link to="/mis-pedidos">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a mis pedidos
        </Link>
      </Button>

      {orderQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-12 w-64 rounded-xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : orderQuery.isError ? (
        orderQuery.error instanceof ApiError && orderQuery.error.status === 404 ? (
          <ErrorState
            title="Pedido no encontrado"
            message="El pedido no existe o no tenés permiso para verlo."
          />
        ) : (
          <ErrorState
            title="No pudimos cargar el pedido"
            message={getErrorMessage(orderQuery.error)}
            onRetry={() => void orderQuery.refetch()}
          />
        )
      ) : order ? (
        <>
          <PageHeader
            title={`Pedido #${order.id.slice(0, 8)}`}
            description={`Realizado el ${formatDate(order.date)}`}
          />

          <Card className="mt-8">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <CardTitle>Detalle del pedido</CardTitle>
              <Badge variant={ORDER_STATE_BADGE[order.state]}>
                {ORDER_STATE_LABELS[order.state]}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-5">
              <OrderItemsList items={order.items} />
              <div className="flex items-center justify-between border-t border-line pt-4">
                <span className="text-sm font-medium text-ink-600">Total</span>
                <span className="text-xl font-bold text-ink-950">
                  {formatMoney(order.total)}
                </span>
              </div>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
