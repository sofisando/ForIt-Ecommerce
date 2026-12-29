import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { Category } from "@/shared/api/types";
import { HorizontalCarousel } from "@/shared/ui/carousel";

export function CategoryCarousel({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;

  return (
    <section aria-labelledby="categorias-inicio" className="space-y-4">
      <div>
        <h2
          id="categorias-inicio"
          className="text-xl font-bold tracking-tight text-ink-950"
        >
          Categorías
        </h2>
        <p className="mt-0.5 text-sm text-ink-500">
          Explorá por tipo de producto.
        </p>
      </div>

      <HorizontalCarousel ariaLabel="Categorías">
        {categories.map((category) => (
          <Link
            key={category.id}
            to={`/?cat=${encodeURIComponent(category.id)}#catalogo`}
            className="group flex w-40 shrink-0 snap-start items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-lg sm:w-48"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700 transition-colors group-hover:bg-brand-600 group-hover:text-white">
              {category.name.charAt(0).toUpperCase()}
            </span>
            <span className="line-clamp-2 min-w-0 flex-1 text-sm font-semibold text-ink-900">
              {category.name}
            </span>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-ink-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600"
              aria-hidden="true"
            />
          </Link>
        ))}
      </HorizontalCarousel>
    </section>
  );
}
