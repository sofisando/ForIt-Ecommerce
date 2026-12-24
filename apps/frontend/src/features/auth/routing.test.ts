import { describe, expect, it } from "vitest";
import { canAccess, homeForRole, safeFrom } from "./routing";

describe("auth routing helpers", () => {
  it("envía a cada rol a su home", () => {
    expect(homeForRole("ADMIN")).toBe("/admin");
    expect(homeForRole("CLIENT")).toBe("/");
  });

  it("limita carrito y mi cuenta a CLIENT", () => {
    expect(canAccess("CLIENT", "/carrito")).toBe(true);
    expect(canAccess("ADMIN", "/carrito")).toBe(false);
    expect(canAccess("CLIENT", "/mi-cuenta")).toBe(true);
    expect(canAccess("ADMIN", "/mi-cuenta")).toBe(false);
    expect(canAccess("CLIENT", "/favoritos")).toBe(true);
    expect(canAccess("ADMIN", "/favoritos")).toBe(false);
  });

  it("limita /admin a ADMIN", () => {
    expect(canAccess("ADMIN", "/admin")).toBe(true);
    expect(canAccess("ADMIN", "/admin/productos")).toBe(true);
    expect(canAccess("CLIENT", "/admin")).toBe(false);
    expect(canAccess("CLIENT", "/admin/categorias")).toBe(false);
  });

  it("permite rutas públicas a ambos roles", () => {
    expect(canAccess("CLIENT", "/")).toBe(true);
    expect(canAccess("ADMIN", "/productos/abc")).toBe(true);
    expect(canAccess("CLIENT", "/login")).toBe(true);
  });

  it("rechaza redirects externos o malformados en from", () => {
    expect(safeFrom("/carrito?x=1")).toBe("/carrito?x=1");
    expect(safeFrom("https://evil.example")).toBeNull();
    expect(safeFrom("//evil.example")).toBeNull();
    expect(safeFrom(null)).toBeNull();
    expect(safeFrom("")).toBeNull();
  });
});
