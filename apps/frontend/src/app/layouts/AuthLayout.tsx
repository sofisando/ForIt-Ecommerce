import { ArrowLeft, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { STORE_NAME } from "@/shared/config/store";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { Logo } from "@/shared/ui/logo";

const highlights = [
  {
    icon: ShoppingBag,
    title: "Carrito guardado",
    description: "Tus productos te esperan en tu cuenta.",
  },
  {
    icon: ShieldCheck,
    title: "Acceso seguro",
    description: "Tu sesión se valida en el servidor.",
  },
  {
    icon: Sparkles,
    title: "Compra simple",
    description: "Encontrá, elegí y listo.",
  },
];

export function AuthLayout() {
  const location = useLocation();
  const isRegister = location.pathname.startsWith("/registro");
  const switchTo = isRegister ? "/login" : "/registro";
  const switchHref = `${switchTo}${location.search}`;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <div className="flex items-center justify-between p-5 lg:hidden">
        <Logo />
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-ink-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver
        </Link>
      </div>

      <main className="flex flex-1 items-center justify-center p-4 sm:p-8">
        <div className="relative w-full max-w-6xl overflow-hidden rounded-3xl border border-line bg-surface shadow-card lg:min-h-[680px]">
          <section
            className={cn(
              "flex w-full items-center justify-center px-5 py-10 transition-[left] duration-700 ease-in-out sm:px-10 lg:absolute lg:inset-y-0 lg:w-1/2 lg:px-12 lg:py-12",
              isRegister ? "lg:left-1/2" : "lg:left-0",
            )}
          >
            <div
              key={location.pathname}
              className="w-full max-w-md animate-fade-in"
            >
              <Outlet />
            </div>
          </section>

          <aside
            className={cn(
              "relative hidden flex-col justify-between overflow-hidden bg-linear-to-br from-brand-950 via-brand-900 to-brand-800 p-10 text-white transition-transform duration-700 ease-in-out lg:absolute lg:inset-y-0 lg:left-0 lg:flex lg:w-1/2",
              isRegister ? "lg:translate-x-0" : "lg:translate-x-full",
            )}
            aria-label="Información de la tienda"
          >
            <div
              className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-500/30 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-brand-400/20 blur-3xl"
              aria-hidden="true"
            />

            <div className="relative">
              <Logo tone="light" />
            </div>

            <div
              key={isRegister ? "register-overlay" : "login-overlay"}
              className="relative max-w-md animate-fade-in space-y-6"
            >
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-200">
                  {STORE_NAME}
                </p>
                <h2 className="text-4xl font-bold leading-tight tracking-tight text-balance">
                  {isRegister
                    ? "¿Ya tenés cuenta?"
                    : "¿Primera vez por acá?"}
                </h2>
                <p className="text-sm leading-relaxed text-brand-100">
                  {isRegister
                    ? "Ingresá para seguir con tu carrito, tus datos y tus compras desde cualquier dispositivo."
                    : "Creá tu cuenta para guardar tu carrito, comprar más rápido y acceder a tu perfil desde cualquier dispositivo."}
                </p>
              </div>

              <Button
                asChild
                size="lg"
                className="bg-white text-brand-900 hover:bg-brand-50"
              >
                <Link to={switchHref}>
                  {isRegister ? "Ingresar" : "Crear cuenta"}
                </Link>
              </Button>

              <ul className="space-y-4 pt-2">
                {highlights.map(({ icon: Icon, title, description }) => (
                  <li key={title} className="flex gap-3">
                    <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-brand-100">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {title}
                      </p>
                      <p className="text-sm text-brand-100/80">
                        {description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <p className="relative text-xs text-brand-200">
              © {new Date().getFullYear()} {STORE_NAME}
            </p>
          </aside>
        </div>
      </main>

      <p className="pb-6 text-center text-xs text-ink-400 lg:hidden">
        <Link to="/" className="hover:text-ink-600">
          Volver al catálogo
        </Link>
      </p>
    </div>
  );
}
