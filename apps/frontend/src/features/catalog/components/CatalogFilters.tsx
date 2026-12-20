import { Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import type { Category } from "@/shared/api/types";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { Field } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";

interface CatalogFiltersProps {
  categories: Category[];
  search: string;
  categoryId: string;
  minPrice: string;
  maxPrice: string;
  onSearch: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onPriceChange: (min: string, max: string) => void;
  onPriceClear: () => void;
}

export function CatalogFilters({
  categories,
  search,
  categoryId,
  minPrice,
  maxPrice,
  onSearch,
  onCategoryChange,
  onPriceChange,
  onPriceClear,
}: CatalogFiltersProps) {
  const [searchInput, setSearchInput] = useState(search);
  const [minInput, setMinInput] = useState(minPrice);
  const [maxInput, setMaxInput] = useState(maxPrice);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    setMinInput(minPrice);
    setMaxInput(maxPrice);
  }, [minPrice, maxPrice]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(searchInput.trim());
  };

  const handlePrice = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onPriceChange(minInput.trim(), maxInput.trim());
  };

  const hasPriceFilter = Boolean(minPrice || maxPrice);

  return (
    <div className="space-y-5 rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
      <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Buscar productos..."
            aria-label="Buscar productos"
            className="pl-10"
          />
        </div>
        <Button type="submit" variant="secondary">
          Buscar
        </Button>
      </form>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
          Categorías
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onCategoryChange("")}
            aria-pressed={!categoryId}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
              !categoryId
                ? "border-brand-600 bg-brand-600 text-white"
                : "border-line bg-surface text-ink-600 hover:border-ink-300 hover:text-ink-900",
            )}
          >
            Todas
          </button>
          {categories.map((category) => {
            const active = categoryId === category.id;

            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onCategoryChange(category.id)}
                aria-pressed={active}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-line bg-surface text-ink-600 hover:border-ink-300 hover:text-ink-900",
                )}
              >
                {category.name}
              </button>
            );
          })}
        </div>
      </div>

      <form
        onSubmit={handlePrice}
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <div className="grid flex-1 grid-cols-2 gap-3">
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
        </div>
        <div className="flex gap-2">
          <Button type="submit" variant="secondary">
            Aplicar
          </Button>
          {hasPriceFilter && (
            <Button type="button" variant="ghost" onClick={onPriceClear}>
              Limpiar
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
