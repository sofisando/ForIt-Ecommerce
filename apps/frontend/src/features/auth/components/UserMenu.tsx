import {
  ClipboardList,
  Heart,
  LogOut,
  Shield,
  User as UserIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { initials } from "@/shared/lib/format";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { useAuth } from "../use-auth";

export function UserMenu() {
  const { user, logout } = useAuth();

  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="rounded-full focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
          aria-label="Abrir menú de usuario"
        >
          <Avatar>
            <AvatarFallback>{initials(user.name)}</AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>
          <p className="truncate text-sm font-semibold text-ink-900">
            {user.name}
          </p>
          <p className="truncate text-xs text-ink-500">{user.email}</p>
          <Badge
            className="mt-1.5"
            variant={user.role === "ADMIN" ? "brand" : "neutral"}
          >
            {user.role === "ADMIN" ? "Administrador" : "Cliente"}
          </Badge>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/mi-cuenta">
            <UserIcon className="h-4 w-4" aria-hidden="true" />
            Mi cuenta
          </Link>
        </DropdownMenuItem>
        {user.role === "CLIENT" && (
          <>
            <DropdownMenuItem asChild>
              <Link to="/favoritos">
                <Heart className="h-4 w-4" aria-hidden="true" />
                Mis favoritos
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/mis-pedidos">
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                Mis pedidos
              </Link>
            </DropdownMenuItem>
          </>
        )}
        {user.role === "ADMIN" && (
          <>
            <DropdownMenuItem asChild>
              <Link to="/admin">
                <Shield className="h-4 w-4" aria-hidden="true" />
                Panel admin
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/admin/pedidos">
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                Pedidos
              </Link>
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            void logout();
          }}
          className="text-red-600 focus:bg-red-50 focus:text-red-700"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
