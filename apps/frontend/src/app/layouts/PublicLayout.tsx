import {
  ChevronDown,
  ClipboardList,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  TicketPercent,
  Tag,
  X,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { CartBadge } from "@/features/cart/components/CartBadge";
import { UserMenu } from "@/features/auth/components/UserMenu";
import { useAuth } from "@/features/auth/use-auth";
import { useCategories } from "@/features/catalog/hooks/use-products";
import { cn } from "@/shared/lib/cn";
import { STORE_NAME } from "@/shared/config/store";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Input } from "@/shared/ui/input";
import { Logo } from "@/shared/ui/logo";

function categoryHref(categoryId: string) {
  return `/?cat=${encodeURIComponent(categoryId)}#catalogo`;
}

function HeaderSearch({ onSubmitted }: { onSubmitted?: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const locationParams = new URLSearchParams(location.search);
  const currentSearch =
    location.pathname === "/" ? (locationParams.get("q") ?? "") : "";
  const [value, setValue] = useState(currentSearch);

  useEffect(() => {
    setValue(currentSearch);
  }, [currentSearch]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    const params = new URLSearchParams();

    if (trimmed) params.set("q", trimmed);

    const query = params.toString();
    navigate(`${query ? `/?${query}` : "/"}#catalogo`);
    onSubmitted?.();
  };

  return (
    <form onSubmit={handleSubmit} className="w-full" role="search">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Buscar productos..."
          aria-label="Buscar en el catálogo"
          className="bg-surface pl-10"
        />
      </div>
    </form>
  );
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
    isActive
      ? "bg-ink-100 text-ink-900"
      : "text-ink-600 hover:bg-ink-100/70 hover:text-ink-900",
  );

export function PublicLayout() {
  const { status, user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const categoriesQuery = useCategories();
  const categories = categoriesQuery.data?.items ?? [];
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/90 backdrop-blur">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center gap-3 sm:gap-5">
            <Logo />

            <div className="hidden flex-1 justify-center md:flex">
              <div className="w-full max-w-xl">
                <HeaderSearch />
              </div>
            </div>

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
                <div className="hidden items-center gap-2 sm:flex">
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/login">Ingresar</Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link to="/registro">Crear cuenta</Link>
                  </Button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setMobileOpen((open) => !open)}
                className="grid h-10 w-10 place-items-center rounded-xl text-ink-700 transition-colors hover:bg-ink-100 hover:text-ink-900 md:hidden"
                aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav"
              >
                {mobileOpen ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Menu className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <nav
            className="hidden items-center gap-1 border-t border-line/70 py-1.5 md:flex"
            aria-label="Principal"
          >
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-600 transition-colors hover:bg-ink-100/70 hover:text-ink-900"
                >
                  Categorías
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-60">
                <DropdownMenuLabel className="text-xs font-semibold uppercase tracking-wide text-ink-400">
                  Explorar
                </DropdownMenuLabel>
                <DropdownMenuItem asChild>
                  <Link to="/#catalogo">Todas las categorías</Link>
                </DropdownMenuItem>
                {categories.length > 0 && <DropdownMenuSeparator />}
                {categoriesQuery.isLoading && (
                  <DropdownMenuItem disabled>Cargando...</DropdownMenuItem>
                )}
                {categories.map((category) => (
                  <DropdownMenuItem key={category.id} asChild>
                    <Link to={categoryHref(category.id)}>{category.name}</Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <NavLink to="/ofertas" className={navLinkClass}>
              Ofertas
            </NavLink>
            <NavLink to="/cupones" className={navLinkClass}>
              Cupones
            </NavLink>
            {user?.role === "CLIENT" && (
              <>
                <NavLink to="/favoritos" className={navLinkClass}>
                  Favoritos
                </NavLink>
                <NavLink to="/mis-pedidos" className={navLinkClass}>
                  Mis pedidos
                </NavLink>
              </>
            )}
          </nav>
        </div>

        {mobileOpen && (
          <div
            id="mobile-nav"
            className="border-t border-line bg-surface px-4 py-4 shadow-lg md:hidden"
          >
            <HeaderSearch onSubmitted={() => setMobileOpen(false)} />

            <nav className="mt-4 space-y-1" aria-label="Principal móvil">
              <Link
                to="/ofertas"
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-100"
              >
                <Tag className="h-4 w-4" aria-hidden="true" />
                Ofertas
              </Link>
              <Link
                to="/cupones"
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-100"
              >
                <TicketPercent className="h-4 w-4" aria-hidden="true" />
                Cupones
              </Link>
              {user?.role === "CLIENT" && (
                <>
                  <Link
                    to="/favoritos"
                    className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-100"
                  >
                    <Heart className="h-4 w-4" aria-hidden="true" />
                    Mis favoritos
                  </Link>
                  <Link
                    to="/mis-pedidos"
                    className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-100"
                  >
                    <ClipboardList className="h-4 w-4" aria-hidden="true" />
                    Mis pedidos
                  </Link>
                </>
              )}
            </nav>

            <div className="mt-4 border-t border-line pt-4">
              <p className="px-3 text-xs font-semibold uppercase tracking-wide text-ink-400">
                Categorías
              </p>
              <div className="mt-2 grid gap-1">
                <Link
                  to="/#catalogo"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-100"
                >
                  Todas las categorías
                </Link>
                {categories.map((category) => (
                  <Link
                    key={category.id}
                    to={categoryHref(category.id)}
                    className="rounded-lg px-3 py-2 text-sm text-ink-600 hover:bg-ink-100 hover:text-ink-900"
                  >
                    {category.name}
                  </Link>
                ))}
              </div>
            </div>

            {status === "anonymous" && (
              <div className="mt-4 grid gap-2 border-t border-line pt-4 sm:hidden">
                <Button asChild variant="secondary" size="sm">
                  <Link to="/login">Ingresar</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/registro">Crear cuenta</Link>
                </Button>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-ink-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            © {new Date().getFullYear()} {STORE_NAME}. Todos los derechos
            reservados.
          </p>
          <p>Catálogo, carrito y cuenta en un solo lugar.</p>
        </div>
      </footer>
    </div>
  );
}
