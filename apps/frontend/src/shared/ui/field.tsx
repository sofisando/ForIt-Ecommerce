import { Info } from "lucide-react";
import type { ReactNode } from "react";

interface FieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  info?: string;
  infoAlign?: "left" | "right";
  required?: boolean;
  children: ReactNode;
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  info,
  infoAlign = "left",
  required,
  children,
}: FieldProps) {
  const infoId = htmlFor ? `${htmlFor}-info` : undefined;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <label
          htmlFor={htmlFor}
          className="block text-sm font-medium text-ink-800"
        >
          {label}
          {required && <span className="text-red-600"> *</span>}
        </label>
        {info && (
          <span className="group relative inline-flex shrink-0">
            <button
              type="button"
              aria-label={`Más información sobre ${label}`}
              aria-describedby={infoId}
              className="inline-flex h-4 w-4 items-center justify-center rounded-full text-ink-400 transition-colors hover:text-ink-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span
              id={infoId}
              role="tooltip"
              className={`invisible absolute top-full z-20 mt-1.5 w-60 max-w-[calc(100vw-2.5rem)] rounded-lg border border-line bg-surface p-2.5 text-left text-xs font-normal leading-relaxed text-ink-700 opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 ${
                infoAlign === "right"
                  ? "left-0 sm:left-auto sm:right-0"
                  : "left-0"
              }`}
            >
              {info}
            </span>
          </span>
        )}
      </div>
      {children}
      {hint && !error && <p className="text-xs text-ink-500">{hint}</p>}
      {error && (
        <p className="text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
