import { ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/shared/lib/cn";
import { STORE_NAME } from "@/shared/config/store";

interface LogoProps {
  tone?: "dark" | "light";
  compact?: boolean;
}

export function Logo({ tone = "dark", compact = false }: LogoProps) {
  return (
    <Link
      to="/"
      className="inline-flex shrink-0 items-center gap-2.5"
      aria-label={`${STORE_NAME}, ir al catálogo`}
    >
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white shadow-sm">
        <ShoppingBag className="h-5 w-5" aria-hidden="true" />
      </span>
      {!compact && (
        <span
          className={cn(
            "text-lg font-bold tracking-tight",
            tone === "light" ? "text-white" : "text-ink-900",
          )}
        >
          {STORE_NAME}
        </span>
      )}
    </Link>
  );
}
