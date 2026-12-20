import { ShieldX } from "lucide-react";
import { Link } from "react-router-dom";
import { homeForRole } from "@/features/auth/routing";
import { useAuth } from "@/features/auth/use-auth";
import { Button } from "@/shared/ui/button";

export function ForbiddenPage() {
  const { user } = useAuth();
  const destination = user ? homeForRole(user.role) : "/login";

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <span className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 text-amber-600">
        <ShieldX className="h-7 w-7" aria-hidden="true" />
      </span>
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-600">
        Error 403
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">
        No tenés permiso para entrar acá
      </h1>
      <p className="mt-3 text-sm text-ink-500">
        Tu cuenta no tiene acceso a esta sección. Si creés que es un error,
        volvé al inicio o iniciá sesión con otra cuenta.
      </p>
      <Button asChild className="mt-6">
        <Link to={destination}>{user ? "Ir al inicio" : "Iniciar sesión"}</Link>
      </Button>
    </div>
  );
}
