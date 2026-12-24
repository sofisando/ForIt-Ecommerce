import type { RouteObject } from "react-router-dom";
import { RootLayout } from "./RootLayout";
import { AdminLayout } from "./layouts/AdminLayout";
import { AuthLayout } from "./layouts/AuthLayout";
import { PublicLayout } from "./layouts/PublicLayout";
import { ForbiddenPage } from "./pages/ForbiddenPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { RouteErrorPage } from "./pages/RouteErrorPage";
import { AccountPage } from "@/features/account/pages/AccountPage";
import { AdminCategoriesPage } from "@/features/admin/categories/pages/AdminCategoriesPage";
import { AdminDiscountFormPage } from "@/features/admin/discounts/pages/AdminDiscountFormPage";
import { AdminDiscountsPage } from "@/features/admin/discounts/pages/AdminDiscountsPage";
import { AdminOrderDetailPage } from "@/features/orders/pages/AdminOrderDetailPage";
import { AdminOrdersPage } from "@/features/orders/pages/AdminOrdersPage";
import { MyOrderDetailPage } from "@/features/orders/pages/MyOrderDetailPage";
import { MyOrdersPage } from "@/features/orders/pages/MyOrdersPage";
import { AdminDashboardPage } from "@/features/admin/pages/AdminDashboardPage";
import { AdminProductsPage } from "@/features/admin/products/pages/AdminProductsPage";
import { ProductFormPage } from "@/features/admin/products/pages/ProductFormPage";
import { RequireRole } from "@/features/auth/guards";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { RegisterPage } from "@/features/auth/pages/RegisterPage";
import { CartPage } from "@/features/cart/pages/CartPage";
import { CatalogPage } from "@/features/catalog/pages/CatalogPage";
import { ProductDetailPage } from "@/features/catalog/pages/ProductDetailPage";
import { FavoritesPage } from "@/features/favorites/pages/FavoritesPage";
import { CouponsPage } from "@/features/marketing/pages/CouponsPage";
import { OffersPage } from "@/features/marketing/pages/OffersPage";

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: "/login", element: <LoginPage /> },
          { path: "/registro", element: <RegisterPage /> },
        ],
      },
      {
        element: <PublicLayout />,
        children: [
          { path: "/", element: <CatalogPage /> },
          { path: "/productos/:id", element: <ProductDetailPage /> },
          { path: "/ofertas", element: <OffersPage /> },
          { path: "/cupones", element: <CouponsPage /> },
          {
            path: "/carrito",
            element: (
              <RequireRole roles={["CLIENT"]} fallback="/admin">
                <CartPage />
              </RequireRole>
            ),
          },
          {
            path: "/favoritos",
            element: (
              <RequireRole roles={["CLIENT"]} fallback="/admin">
                <FavoritesPage />
              </RequireRole>
            ),
          },
          {
            path: "/mi-cuenta",
            element: (
              <RequireRole roles={["CLIENT"]} fallback="/admin">
                <AccountPage />
              </RequireRole>
            ),
          },
          {
            path: "/mis-pedidos",
            element: (
              <RequireRole roles={["CLIENT"]} fallback="/admin">
                <MyOrdersPage />
              </RequireRole>
            ),
          },
          {
            path: "/mis-pedidos/:id",
            element: (
              <RequireRole roles={["CLIENT"]} fallback="/admin">
                <MyOrderDetailPage />
              </RequireRole>
            ),
          },
        ],
      },
      {
        path: "/admin",
        element: (
          <RequireRole roles={["ADMIN"]} fallback="/sin-permiso">
            <AdminLayout />
          </RequireRole>
        ),
        children: [
          { index: true, element: <AdminDashboardPage /> },
          { path: "productos", element: <AdminProductsPage /> },
          { path: "productos/nuevo", element: <ProductFormPage /> },
          { path: "productos/:id/editar", element: <ProductFormPage /> },
          { path: "categorias", element: <AdminCategoriesPage /> },
          { path: "descuentos", element: <AdminDiscountsPage /> },
          { path: "descuentos/nuevo", element: <AdminDiscountFormPage /> },
          {
            path: "descuentos/:id/editar",
            element: <AdminDiscountFormPage />,
          },
          { path: "pedidos", element: <AdminOrdersPage /> },
          { path: "pedidos/:id", element: <AdminOrderDetailPage /> },
        ],
      },
      { path: "/sin-permiso", element: <ForbiddenPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
