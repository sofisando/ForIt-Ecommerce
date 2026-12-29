import { SlidersHorizontal } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { Field } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";

interface CatalogFiltersProps {
  minPrice: string;
  maxPrice: string;
  onPriceChange: (min: string, max: string) => void;
  onPriceClear: () => void;
}

export function CatalogFilters({
  minPrice,
  maxPrice,
  onPriceChange,
  onPriceClear,
}: CatalogFiltersProps) {
  const [minInput, setMinInput] = useState(minPrice);
  const [maxInput, setMaxInput] = useState(maxPrice);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMinInput(minPrice);
    setMaxInput(maxPrice);
  }, [minPrice, maxPrice]);

  const handlePrice = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onPriceChange(minInput.trim(), maxInput.trim());
  };

  const hasPriceFilter = Boolean(minPrice || maxPrice);

  return (
    <aside
      aria-label="Filtros del catálogo"
      className="lg:sticky lg:top-28 lg:self-start"
    >
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink-900">Filtros</h3>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="lg:hidden"
            aria-expanded={mobileOpen}
            aria-controls="catalog-price-filters"
            onClick={() => setMobileOpen((open) => !open)}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            {hasPriceFilter ? "Filtros (1)" : "Filtros"}
          </Button>
        </div>

        <form
          id="catalog-price-filters"
          onSubmit={handlePrice}
          className={cn("mt-4 space-y-3", !mobileOpen && "hidden lg:block")}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
              Precio
            </p>
            {hasPriceFilter && (
              <button
                type="button"
                onClick={onPriceClear}
                className="text-xs font-medium text-brand-700 hover:underline"
              >
                Limpiar
              </button>
            )}
          </div>

          <Field label="Precio mínimo" htmlFor="catalog-min-price">
            <Input
              id="catalog-min-price"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="0"
              value={minInput}
              onChange={(event) => setMinInput(event.target.value)}
            />
          </Field>

          <Field label="Precio máximo" htmlFor="catalog-max-price">
            <Input
              id="catalog-max-price"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="Sin límite"
              value={maxInput}
              onChange={(event) => setMaxInput(event.target.value)}
            />
          </Field>

          <Button type="submit" variant="secondary" className="w-full">
            Aplicar
          </Button>
        </form>
      </div>
    </aside>
  );
}
