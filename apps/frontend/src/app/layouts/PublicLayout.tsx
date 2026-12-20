import { ShoppingBag } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { CartBadge } from "@/features/cart/components/CartBadge";
import { UserMenu } from "@/features/auth/components/UserMenu";
import { useAuth } from "@/features/auth/use-auth";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { Logo } from "@/shared/ui/logo";

export function PublicLayout() {
  const { status, user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/80 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:gap-6 sm:px-6 lg:px-8">
          <Logo />

          <nav className="hidden items-center gap-1 sm:flex" aria-label="Principal">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-ink-100 text-ink-900"
                    : "text-ink-600 hover:bg-ink-100/70 hover:text-ink-900",
                )
              }
            >
              Catálogo
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {user?.role === "CLIENT" && (
              <Link
                to="/carrito"
                className="relative grid h-10 w-10 place-items-center rounded-xl text-ink-700 transition-colors hover:bg-ink-100 hover:text-ink-900"
                aria-label="Ir al carrito"
              >
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                <CartBadge />
              </Link>
            )}

            {status === "loading" ? (
              <div className="h-9 w-9 animate-pulse rounded-full bg-ink-100" />
            ) : status === "authenticated" && user ? (
              <UserMenu />
            ) : (
              <div className="flex items-center gap-2">
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">Ingresar</Link>
                </Button>
                <Button asChild size="sm" className="hidden sm:inline-flex">
                  <Link to="/registro">Crear cuenta</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-ink-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} ForIt. Todos los derechos reservados.</p>
          <p>Catálogo y carrito conectados a ForIt API.</p>
        </div>
      </footer>
    </div>
  );
}
