import { ClipboardList, Package, Plus, Tags, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useAdminCategories } from "@/features/admin/categories/hooks/use-admin-categories";
import { useAdminProducts } from "@/features/admin/products/hooks/use-admin-products";
import { useAdminOrders } from "@/features/orders/hooks/use-orders";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";

export function AdminDashboardPage() {
  const productsQuery = useAdminProducts({ page: 1, limit: 1 });
  const categoriesQuery = useAdminCategories();
  const ordersQuery = useAdminOrders({ page: 1, limit: 1 });

  const productsTotal = productsQuery.data?.total;
  const categoriesTotal = categoriesQuery.data?.total;
  const ordersTotal = ordersQuery.data?.total;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Panel de administración"
        description="Gestioná el catálogo, las categorías y los pedidos de la tienda."
        actions={
          <Button asChild>
            <Link to="/admin/productos/nuevo">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nuevo producto
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle>Productos</CardTitle>
                <CardDescription>
                  Altas, ediciones y bajas del catálogo.
                </CardDescription>
              </div>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
                <Package className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {productsQuery.isLoading ? (
              <Skeleton className="h-9 w-24" />
            ) : productsQuery.isError ? (
              <p className="text-sm text-red-600">
                No se pudo obtener el total.
              </p>
            ) : (
              <p className="text-3xl font-bold tracking-tight text-ink-950">
                {productsTotal ?? 0}
                <span className="ml-2 text-sm font-medium text-ink-500">
                  productos
                </span>
              </p>
            )}
            <Button asChild variant="secondary" className="w-full">
              <Link to="/admin/productos">
                Gestionar productos
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle>Categorías</CardTitle>
                <CardDescription>
                  Organizá cómo se agrupa el catálogo.
                </CardDescription>
              </div>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
                <Tags className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {categoriesQuery.isLoading ? (
              <Skeleton className="h-9 w-24" />
            ) : categoriesQuery.isError ? (
              <p className="text-sm text-red-600">
                No se pudo obtener el total.
              </p>
            ) : (
              <p className="text-3xl font-bold tracking-tight text-ink-950">
                {categoriesTotal ?? 0}
                <span className="ml-2 text-sm font-medium text-ink-500">
                  categorías
                </span>
              </p>
            )}
            <Button asChild variant="secondary" className="w-full">
              <Link to="/admin/categorias">
                Gestionar categorías
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle>Pedidos</CardTitle>
                <CardDescription>
                  Revisá el estado de las compras de los clientes.
                </CardDescription>
              </div>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
                <ClipboardList className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {ordersQuery.isLoading ? (
              <Skeleton className="h-9 w-24" />
            ) : ordersQuery.isError ? (
              <p className="text-sm text-red-600">
                No se pudo obtener el total.
              </p>
            ) : (
              <p className="text-3xl font-bold tracking-tight text-ink-950">
                {ordersTotal ?? 0}
                <span className="ml-2 text-sm font-medium text-ink-500">
                  pedidos
                </span>
              </p>
            )}
            <Button asChild variant="secondary" className="w-full">
              <Link to="/admin/pedidos">
                Gestionar pedidos
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Atajos</CardTitle>
          <CardDescription>
            El panel no permite gestionar usuarios en esta etapa.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link to="/admin/productos/nuevo">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Crear producto
            </Link>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link to="/admin/pedidos">Ver pedidos</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link to="/">Ver tienda</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
