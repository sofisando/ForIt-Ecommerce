import { Tag, TicketPercent, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";

interface ComingSoonProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

function ComingSoon({ icon: Icon, title, description }: ComingSoonProps) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <span className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
        <Icon className="h-7 w-7" aria-hidden="true" />
      </span>
      <Badge variant="warning">Próximamente</Badge>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink-950">
        {title}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-500">{description}</p>
      <Button asChild className="mt-6">
        <Link to="/">Ir al catálogo</Link>
      </Button>
    </div>
  );
}

export function OffersPage() {
  return (
    <ComingSoon
      icon={Tag}
      title="Ofertas"
      description="Estamos preparando promociones y descuentos especiales. Por ahora podés recorrer todo el catálogo."
    />
  );
}

export function CouponsPage() {
  return (
    <ComingSoon
      icon={TicketPercent}
      title="Cupones"
      description="Pronto vas a poder canjear cupones de descuento en tus compras. Mientras tanto, explorá el catálogo."
    />
  );
}
