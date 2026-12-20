import { Loader2 } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export function Spinner({ className }: { className?: string }) {
  return (
    <Loader2
      className={cn("h-5 w-5 animate-spin text-brand-600", className)}
      aria-hidden="true"
    />
  );
}

export function FullPageLoader({ label = "Cargando..." }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4">
      <Spinner className="h-7 w-7" />
      <p className="text-sm text-ink-500">{label}</p>
    </div>
  );
}
