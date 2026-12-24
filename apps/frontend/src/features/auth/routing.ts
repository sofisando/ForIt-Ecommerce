import type { Role } from "@/shared/api/types";

export function homeForRole(role: Role): string {
  return role === "ADMIN" ? "/admin" : "/";
}

export function canAccess(role: Role, path: string): boolean {
  if (path.startsWith("/admin")) return role === "ADMIN";
  if (
    path.startsWith("/carrito") ||
    path.startsWith("/mi-cuenta") ||
    path.startsWith("/favoritos")
  ) {
    return role === "CLIENT";
  }
  return true;
}

export function safeFrom(value: string | null): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}
