import { ArrowLeft, Info, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { ProductImage } from "@/features/catalog/components/ProductImage";
import { ApiError, getErrorMessage } from "@/shared/api/client";
import { formatMoney } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { ErrorState } from "@/shared/ui/error-state";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { useCart } from "../hooks/use-cart";

export function CartPage() {
  const cartQuery = useCart();
  const cart = cartQuery.data;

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
        <Button asChild variant="ghost" size="sm">
          <Link to="/">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Seguir comprando
          </Link>
        </Button>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
        <ul className="space-y-3">
          {cart.items.map((item) => (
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
                  {formatMoney(item.price)} c/u
                </p>

                <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-2">
                  <span className="inline-flex items-center rounded-lg bg-ink-100 px-2.5 py-1 text-xs font-semibold text-ink-700">
                    Cantidad: {item.quantity}
                  </span>
                  <span className="text-sm font-bold text-ink-950">
                    {formatMoney(item.subtotal)}
                  </span>
                </div>
              </div>
            </li>
          ))}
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

          <Button className="w-full" size="lg" disabled>
            Finalizar compra
          </Button>
          <p className="text-xs text-ink-500">
            El checkout todavía no está disponible. Estamos terminando la
            gestión de pedidos.
          </p>

          <div className="flex gap-2 rounded-xl bg-ink-50 p-3 text-xs text-ink-500">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              La edición de cantidades y la eliminación de productos se van a
              habilitar cuando el backend incorpore esos endpoints.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
