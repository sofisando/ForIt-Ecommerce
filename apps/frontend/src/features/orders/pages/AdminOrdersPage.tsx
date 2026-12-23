import { ClipboardList } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getErrorMessage } from "@/shared/api/client";
import type { OrderState } from "@/shared/api/types";
import { formatDate, formatMoney } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { ErrorState } from "@/shared/ui/error-state";
import { Pagination } from "@/shared/ui/pagination";
import { Select } from "@/shared/ui/select";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared/ui/table";
import { OrderItemsList } from "../components/OrderItemsList";
import { useAdminOrders, useUpdateOrderState } from "../hooks/use-orders";
import {
  NEXT_ORDER_STATES,
  ORDER_STATES,
  ORDER_STATE_BADGE,
  ORDER_STATE_LABELS,
  isOrderState,
} from "../order-status";

const PAGE_SIZE = 10;

export function AdminOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [pendingCancelId, setPendingCancelId] = useState<string | null>(null);
  const updateState = useUpdateOrderState();

  const pageParam = Number(searchParams.get("page") ?? "1");
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const stateParam = searchParams.get("state") ?? "";
  const state = isOrderState(stateParam) ? stateParam : undefined;

  const ordersQuery = useAdminOrders({ page, limit: PAGE_SIZE, state });
  const orders = ordersQuery.data?.items ?? [];
  const total = ordersQuery.data?.total ?? 0;

  const requestStateChange = (id: string, nextState: OrderState) => {
    if (nextState === "CANCELED") {
      setPendingCancelId(id);
      return;
    }

    updateState.mutate({ id, state: nextState });
  };

  const confirmCancel = () => {
    if (!pendingCancelId) return;

    updateState.mutate(
      { id: pendingCancelId, state: "CANCELED" },
      {
        onSettled: () => setPendingCancelId(null),
      },
    );
  };

  const updateParams = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(searchParams);

    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined || value === "") next.delete(key);
      else next.set(key, value);
    }

    setSearchParams(next, { replace: true });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">
          Pedidos
        </h1>
        <p className="max-w-2xl text-sm text-ink-500">
          Revisá los pedidos de todos los clientes y actualizá su estado.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-end">
        <div className="sm:w-64">
          <label
            htmlFor="admin-orders-state"
            className="mb-1.5 block text-xs font-medium text-ink-600"
          >
            Filtrar por estado
          </label>
          <Select
            id="admin-orders-state"
            value={state ?? ""}
            onChange={(event) =>
              updateParams({ state: event.target.value, page: undefined })
            }
          >
            <option value="">Todos los estados</option>
            {ORDER_STATES.map((value) => (
              <option key={value} value={value}>
                {ORDER_STATE_LABELS[value]}
              </option>
            ))}
          </Select>
        </div>
        {state && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => updateParams({ state: undefined, page: undefined })}
          >
            Limpiar filtro
          </Button>
        )}
      </div>

      {ordersQuery.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : ordersQuery.isError ? (
        <ErrorState
          title="No pudimos cargar los pedidos"
          message={getErrorMessage(ordersQuery.error)}
          onRetry={() => void ordersQuery.refetch()}
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={
            state
              ? "No hay pedidos con ese estado"
              : "Todavía no hay pedidos"
          }
          description={
            state
              ? "Probá con otro filtro o mostrá todos los pedidos."
              : "Los pedidos que hagan los clientes van a aparecer acá."
          }
          action={
            state ? (
              <Button
                variant="secondary"
                onClick={() => updateParams({ state: undefined, page: undefined })}
              >
                Ver todos
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Pedido</TableHeaderCell>
                  <TableHeaderCell>Cliente</TableHeaderCell>
                  <TableHeaderCell>Productos</TableHeaderCell>
                  <TableHeaderCell className="text-right">Total</TableHeaderCell>
                  <TableHeaderCell>Estado</TableHeaderCell>
                  <TableHeaderCell className="w-48">Cambiar estado</TableHeaderCell>
                  <TableHeaderCell className="w-28">Detalle</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {orders.map((order) => {
                  const nextStates = NEXT_ORDER_STATES[order.state];
                  const isUpdating =
                    updateState.isPending &&
                    updateState.variables?.id === order.id;

                  return (
                    <TableRow key={order.id}>
                      <TableCell>
                        <Link
                          to={`/admin/pedidos/${order.id}`}
                          className="font-medium text-ink-900 hover:text-brand-700 hover:underline"
                        >
                          #{order.id.slice(0, 8)}
                        </Link>
                        <p className="text-xs text-ink-500">
                          {formatDate(order.date)}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="max-w-40 truncate text-xs font-medium text-ink-700">
                          {order.customerName || order.userId.slice(0, 8)}
                        </p>
                        <p className="max-w-40 truncate text-xs text-ink-500">
                          {order.customerEmail || "—"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p
                          className="max-w-64 truncate text-sm text-ink-700"
                          title={order.items
                            .map((item) => `${item.quantity}× ${item.name}`)
                            .join(", ")}
                        >
                          {order.items
                            .map((item) => `${item.quantity}× ${item.name}`)
                            .join(", ")}
                        </p>
                      </TableCell>
                      <TableCell className="text-right font-semibold text-ink-900">
                        {formatMoney(order.total)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={ORDER_STATE_BADGE[order.state]}>
                          {ORDER_STATE_LABELS[order.state]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={order.state}
                          disabled={isUpdating || nextStates.length === 0}
                          aria-label={`Cambiar estado del pedido ${order.id}`}
                          onChange={(event) =>
                            requestStateChange(
                              order.id,
                              event.target.value as OrderState,
                            )
                          }
                        >
                          <option value={order.state} disabled>
                            {ORDER_STATE_LABELS[order.state]}
                          </option>
                          {nextStates.map((nextState) => (
                            <option key={nextState} value={nextState}>
                              {ORDER_STATE_LABELS[nextState]}
                            </option>
                          ))}
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Button asChild variant="ghost" size="sm">
                          <Link to={`/admin/pedidos/${order.id}`}>
                            Ver detalle
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <ul className="space-y-3 md:hidden">
            {orders.map((order) => {
              const nextStates = NEXT_ORDER_STATES[order.state];
              const isUpdating =
                updateState.isPending &&
                updateState.variables?.id === order.id;

              return (
                <li
                  key={order.id}
                  className="rounded-2xl border border-line bg-surface p-4 shadow-card"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <Link
                        to={`/admin/pedidos/${order.id}`}
                        className="text-sm font-semibold text-ink-900 hover:text-brand-700 hover:underline"
                      >
                        Pedido #{order.id.slice(0, 8)}
                      </Link>
                      <p className="text-xs text-ink-500">
                        {formatDate(order.date)} ·{" "}
                        {order.customerName || `Cliente ${order.userId.slice(0, 8)}`}
                      </p>
                    </div>
                    <Badge variant={ORDER_STATE_BADGE[order.state]}>
                      {ORDER_STATE_LABELS[order.state]}
                    </Badge>
                  </div>

                  <div className="mt-3">
                    <OrderItemsList items={order.items} />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-base font-bold text-ink-950">
                      {formatMoney(order.total)}
                    </span>
                    <div className="w-48">
                      <Select
                        value={order.state}
                        disabled={isUpdating || nextStates.length === 0}
                        aria-label={`Cambiar estado del pedido ${order.id}`}
                        onChange={(event) =>
                          updateState.mutate({
                            id: order.id,
                            state: event.target.value as typeof order.state,
                          })
                        }
                      >
                        <option value={order.state} disabled>
                          {ORDER_STATE_LABELS[order.state]}
                        </option>
                        {nextStates.map((nextState) => (
                          <option key={nextState} value={nextState}>
                            {ORDER_STATE_LABELS[nextState]}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  <div className="mt-3 flex justify-end">
                    <Button asChild variant="secondary" size="sm">
                      <Link to={`/admin/pedidos/${order.id}`}>
                        Ver detalle
                      </Link>
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>

          <Pagination
            page={page}
            limit={PAGE_SIZE}
            total={total}
            onPageChange={(nextPage) =>
              updateParams({
                page: nextPage > 1 ? String(nextPage) : undefined,
              })
            }
          />
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingCancelId)}
        onOpenChange={(open) => {
          if (!open && !updateState.isPending) setPendingCancelId(null);
        }}
        title="¿Cancelar el pedido?"
        description={
          pendingCancelId
            ? `El pedido #${pendingCancelId.slice(0, 8)} se va a cancelar y se repondrá el stock de sus productos. Esta acción es irreversible: un pedido cancelado no puede volver a otro estado.`
            : ""
        }
        confirmLabel="Sí, cancelar pedido"
        isPending={updateState.isPending}
        onConfirm={confirmCancel}
      />
    </div>
  );
}
