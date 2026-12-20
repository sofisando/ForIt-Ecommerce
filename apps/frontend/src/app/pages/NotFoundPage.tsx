import { Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/shared/ui/button";

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <span className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-ink-100 text-ink-500">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </span>
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-600">
        Error 404
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">
        No encontramos esta página
      </h1>
      <p className="mt-3 text-sm text-ink-500">
        Puede que el enlace esté mal escrito o que el producto ya no esté
        disponible.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">Volver al catálogo</Link>
      </Button>
    </div>
  );
}
