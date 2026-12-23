import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Store,
  Tags,
  TicketPercent,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "@/features/auth/use-auth";
import { cn } from "@/shared/lib/cn";
import { initials } from "@/shared/lib/format";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Logo } from "@/shared/ui/logo";

const navItems = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/productos", label: "Productos", icon: Package, end: false },
  { to: "/admin/categorias", label: "Categorías", icon: Tags, end: false },
  {
    to: "/admin/descuentos",
    label: "Descuentos",
    icon: TicketPercent,
    end: false,
  },
  { to: "/admin/pedidos", label: "Pedidos", icon: ClipboardList, end: false },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center border-b border-line px-5">
        <Logo />
        <Badge variant="brand" className="ml-auto">
          Admin
        </Badge>
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Panel de administración">
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-ink-600 hover:bg-ink-100 hover:text-ink-900",
                )
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-line p-4">
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarFallback>{initials(user?.name ?? "Admin")}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink-900">
              {user?.name}
            </p>
            <p className="truncate text-xs text-ink-500">{user?.email}</p>
          </div>
        </div>

        <div className="mt-3 grid gap-1">
          <Link
            to="/"
            onClick={onNavigate}
            className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-900"
          >
            <Store className="h-4 w-4" aria-hidden="true" />
            Ver tienda
          </Link>
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              void logout();
            }}
            className="flex items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-red-600 transition-colors hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-canvas lg:flex">
      <header className="flex h-16 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
        <Logo />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="grid h-10 w-10 place-items-center rounded-xl text-ink-700 transition-colors hover:bg-ink-100"
          aria-label="Abrir menú de administración"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-line bg-surface lg:flex lg:flex-col">
        <SidebarContent />
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink-950/40 backdrop-blur-sm"
            aria-label="Cerrar menú"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-line bg-surface shadow-xl animate-fade-in">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-lg text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-800"
              aria-label="Cerrar menú"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto w-full max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
