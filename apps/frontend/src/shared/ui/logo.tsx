import { Link } from "react-router-dom";
import { cn } from "@/shared/lib/cn";

interface LogoProps {
  tone?: "dark" | "light";
  compact?: boolean;
}

export function Logo({ tone = "dark", compact = false }: LogoProps) {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2.5"
      aria-label="ForIt, ir al catálogo"
    >
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-base font-black text-white shadow-sm">
        F
      </span>
      {!compact && (
        <span
          className={cn(
            "text-lg font-bold tracking-tight",
            tone === "light" ? "text-white" : "text-ink-900",
          )}
        >
          ForIt
        </span>
      )}
    </Link>
  );
}
