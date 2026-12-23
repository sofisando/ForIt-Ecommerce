import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ProductImage } from "@/features/catalog/components/ProductImage";
import { ApiError, getErrorMessage } from "@/shared/api/client";
import { formatMoney } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { ErrorState } from "@/shared/ui/error-state";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  useCart,
  useCheckout,
  useClearCart,
  useRemoveCartItem,
  useUpdateCartItem,
} from "../hooks/use-cart";

export function CartPage() {
  const cartQuery = useCart();
  const cart = cartQuery.data;
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const clearCart = useClearCart();
  const checkout = useCheckout();
  const navigate = useNavigate();
  const [confirmClear, setConfirmClear] = useState(false);

  if (cartQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-40" />
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-28 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (cartQuery.isError) {
    const error = cartQuery.error;
    const forbidden = error instanceof ApiError && error.status === 403;

    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <ErrorState
          title={
            forbidden
              ? "Tu cuenta no puede usar el carrito"
              : "No pudimos cargar tu carrito"
          }
          message={getErrorMessage(error)}
          onRetry={() => void cartQuery.refetch()}
        />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <PageHeader
          title="Tu carrito"
          description="Los productos que agregues van a aparecer acá."
        />
        <div className="mt-8">
          <EmptyState
            icon={ShoppingBag}
            title="Tu carrito está vacío"
            description="Explorá el catálogo y agregá productos para empezar."
            action={
              <Button asChild>
                <Link to="/">Ver catálogo</Link>
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const isClearing = clearCart.isPending;
  const isCheckingOut = checkout.isPending;

  const handleCheckout = () => {
    checkout.mutate(undefined, {
      onSuccess: () => navigate("/mis-pedidos"),
    });
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">
            Tu carrito
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            {cart.totalItems}{" "}
            {cart.totalItems === 1 ? "producto" : "productos"} en tu carrito
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={() => setConfirmClear(true)}
            disabled={isClearing || isCheckingOut}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Vaciar carrito
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Seguir comprando
            </Link>
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
        <ul className="space-y-3">
          {cart.items.map((item) => {
            const isUpdating =
              updateItem.isPending &&
              updateItem.variables?.productId === item.productId;
            const isRemoving =
              removeItem.isPending &&
              removeItem.variables === item.productId;
            const outOfStock = item.quantity > item.stock;

            return (
              <li
                key={item.productId}
                className="flex gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card"
              >
                <Link
                  to={`/productos/${item.productId}`}
                  className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-ink-100 sm:h-24 sm:w-24"
                >
                  <ProductImage src={item.imageUrl} alt={item.name} />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link
                    to={`/productos/${item.productId}`}
                    className="line-clamp-2 text-sm font-semibold text-ink-900 hover:text-brand-700 sm:text-base"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs text-ink-500">
                    {formatMoney(item.price)} c/u · Stock: {item.stock}
                  </p>
                  {outOfStock && (
                    <p className="text-xs font-medium text-red-600" role="alert">
                      Stock insuficiente. Disponible: {item.stock}.
                    </p>
                  )}

                  <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-2">
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        className="h-8 w-8"
                        aria-label={`Disminuir cantidad de ${item.name}`}
                        disabled={isUpdating || item.quantity <= 1}
                        onClick={() =>
                          updateItem.mutate({
                            productId: item.productId,
                            quantity: item.quantity - 1,
                          })
                        }
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <span
                        className="min-w-8 text-center text-sm font-semibold text-ink-900"
                        aria-live="polite"
                      >
                        {item.quantity}
                      </span>
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        className="h-8 w-8"
                        aria-label={`Aumentar cantidad de ${item.name}`}
                        disabled={
                          isUpdating ||
                          outOfStock ||
                          item.quantity >= item.stock
                        }
                        onClick={() =>
                          updateItem.mutate({
                            productId: item.productId,
                            quantity: item.quantity + 1,
                          })
                        }
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-red-600 hover:bg-red-50 hover:text-red-700"
                        aria-label={`Eliminar ${item.name}`}
                        disabled={isRemoving || isUpdating}
                        onClick={() => removeItem.mutate(item.productId)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                    <span className="text-sm font-bold text-ink-950">
                      {formatMoney(item.subtotal)}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <aside className="h-fit space-y-4 rounded-2xl border border-line bg-surface p-5 shadow-card lg:sticky lg:top-24">
          <h2 className="text-base font-semibold text-ink-950">Resumen</h2>

          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-500">Productos</dt>
              <dd className="font-medium text-ink-800">{cart.totalItems}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-base">
              <dt className="font-semibold text-ink-900">Total</dt>
              <dd className="font-bold text-ink-950">
                {formatMoney(cart.total)}
              </dd>
            </div>
          </dl>

          <Button
            className="w-full"
            size="lg"
            onClick={handleCheckout}
            disabled={isCheckingOut || isClearing}
          >
            {isCheckingOut ? "Procesando pedido..." : "Finalizar compra"}
          </Button>
          <p className="text-xs text-ink-500">
            Al confirmar se crea el pedido y se descuenta el stock disponible.
          </p>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmClear}
        onOpenChange={(open) => {
          if (!open && !isClearing) setConfirmClear(false);
        }}
        title="Vaciar carrito"
        description="¿Seguro que querés quitar todos los productos del carrito?"
        confirmLabel="Vaciar carrito"
        isPending={isClearing}
        onConfirm={() => {
          clearCart.mutate(undefined, {
            onSuccess: () => setConfirmClear(false),
          });
        }}
      />
    </div>
  );
}
