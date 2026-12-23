import { ArrowLeft, Mail, User as UserIcon } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ApiError, getErrorMessage } from "@/shared/api/client";
import type { OrderState } from "@/shared/api/types";
import { formatDate, formatMoney } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { ErrorState } from "@/shared/ui/error-state";
import { PageHeader } from "@/shared/ui/page-header";
import { Select } from "@/shared/ui/select";
import { Skeleton } from "@/shared/ui/skeleton";
import { OrderItemsList } from "../components/OrderItemsList";
import { useOrder, useUpdateOrderState } from "../hooks/use-orders";
import {
  NEXT_ORDER_STATES,
  ORDER_STATE_BADGE,
  ORDER_STATE_LABELS,
} from "../order-status";

export function AdminOrderDetailPage() {
  const { id = "" } = useParams<{ id: string }>();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const orderQuery = useOrder(id);
  const updateState = useUpdateOrderState();
  const order = orderQuery.data;

  const requestStateChange = (nextState: OrderState) => {
    if (!order) return;

    if (nextState === "CANCELED") {
      setConfirmCancel(true);
      return;
    }

    updateState.mutate({ id: order.id, state: nextState });
  };

  const handleConfirmCancel = () => {
    if (!order) return;

    updateState.mutate(
      { id: order.id, state: "CANCELED" },
      {
        onSettled: () => setConfirmCancel(false),
      },
    );
  };

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-3">
        <Link to="/admin/pedidos">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a pedidos
        </Link>
      </Button>

      {orderQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-12 w-64 rounded-xl" />
          <div className="grid gap-4 lg:grid-cols-3">
            <Skeleton className="h-72 rounded-2xl lg:col-span-2" />
            <Skeleton className="h-72 rounded-2xl" />
          </div>
        </div>
      ) : orderQuery.isError ? (
        orderQuery.error instanceof ApiError && orderQuery.error.status === 404 ? (
          <ErrorState
            title="Pedido no encontrado"
            message="El pedido no existe."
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

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <CardTitle>Productos</CardTitle>
                  <CardDescription>
                    {order.items.length}{" "}
                    {order.items.length === 1 ? "producto" : "productos"}
                  </CardDescription>
                </div>
                <Badge variant={ORDER_STATE_BADGE[order.state]}>
                  {ORDER_STATE_LABELS[order.state]}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-5">
                <OrderItemsList items={order.items} />
                <div className="flex items-center justify-between border-t border-line pt-4">
                  <span className="text-sm font-medium text-ink-600">
                    Total
                  </span>
                  <span className="text-xl font-bold text-ink-950">
                    {formatMoney(order.total)}
                  </span>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Cliente</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-start gap-2.5">
                    <UserIcon
                      className="mt-0.5 h-4 w-4 shrink-0 text-ink-400"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-ink-900">
                        {order.customerName || "Cliente"}
                      </p>
                      <p className="break-all text-xs text-ink-500">
                        ID: {order.userId}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Mail
                      className="mt-0.5 h-4 w-4 shrink-0 text-ink-400"
                      aria-hidden="true"
                    />
                    <p className="break-all text-ink-700">
                      {order.customerEmail || "—"}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Estado del pedido</CardTitle>
                  <CardDescription>
                    Solo se muestran las transiciones válidas.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Select
                    value={order.state}
                    disabled={
                      updateState.isPending ||
                      NEXT_ORDER_STATES[order.state].length === 0
                    }
                    aria-label={`Cambiar estado del pedido ${order.id}`}
                    onChange={(event) =>
                      requestStateChange(event.target.value as OrderState)
                    }
                  >
                    <option value={order.state} disabled>
                      {ORDER_STATE_LABELS[order.state]}
                    </option>
                    {NEXT_ORDER_STATES[order.state].map((nextState) => (
                      <option key={nextState} value={nextState}>
                        {ORDER_STATE_LABELS[nextState]}
                      </option>
                    ))}
                  </Select>
                  {NEXT_ORDER_STATES[order.state].length === 0 && (
                    <p className="text-xs text-ink-500">
                      Este pedido ya está en un estado final y no se puede
                      modificar.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          <ConfirmDialog
            open={confirmCancel}
            onOpenChange={(open) => {
              if (!open && !updateState.isPending) setConfirmCancel(false);
            }}
            title="¿Cancelar el pedido?"
            description={`El pedido #${order.id.slice(0, 8)} se va a cancelar y se repondrá el stock de sus productos. Esta acción es irreversible: un pedido cancelado no puede volver a otro estado.`}
            confirmLabel="Sí, cancelar pedido"
            isPending={updateState.isPending}
            onConfirm={handleConfirmCancel}
          />
        </>
      ) : null}
    </div>
  );
}
