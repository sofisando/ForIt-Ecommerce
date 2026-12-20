import { ArrowLeft, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react";
import { Link, Outlet } from "react-router-dom";
import { Logo } from "@/shared/ui/logo";

const highlights = [
  {
    icon: ShoppingBag,
    title: "Carrito sincronizado",
    description: "Tus productos quedan guardados en tu cuenta.",
  },
  {
    icon: ShieldCheck,
    title: "Acceso protegido",
    description: "La sesión viaja en una cookie segura y la valida el backend.",
  },
  {
    icon: Sparkles,
    title: "Simple de usar",
    description: "Encontrá lo que buscás y comprá sin vueltas.",
  },
];

export function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-linear-to-br from-brand-950 via-brand-900 to-brand-800 p-10 text-white lg:flex">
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

        <div className="relative max-w-md space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-200">
              ForIt Ecommerce
            </p>
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-balance">
              Tecnología que acompaña tu día a día.
            </h1>
            <p className="text-sm leading-relaxed text-brand-100">
              Creá tu cuenta para guardar tu carrito, seguir tus compras y
              acceder a tu perfil desde cualquier dispositivo.
            </p>
          </div>

          <ul className="space-y-4">
            {highlights.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex gap-3">
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-brand-100">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="text-sm text-brand-100/80">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-brand-200">
          © {new Date().getFullYear()} ForIt
        </p>
      </aside>

      <main className="flex flex-col bg-canvas">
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

        <div className="flex flex-1 items-center justify-center p-5 sm:p-10">
          <div className="w-full max-w-md">
            <Outlet />
            <p className="mt-8 text-center text-xs text-ink-400 lg:hidden">
              <Link to="/" className="hover:text-ink-600">
                Volver al catálogo
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
