import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

interface HorizontalCarouselProps {
  ariaLabel: string;
  children: ReactNode;
}

export function HorizontalCarousel({
  ariaLabel,
  children,
}: HorizontalCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollByPage = (direction: -1 | 1) => {
    const element = scrollerRef.current;

    if (!element) return;

    const amount = Math.max(element.clientWidth * 0.8, 240);

    if (typeof element.scrollBy === "function") {
      element.scrollBy({ left: direction * amount, behavior: "smooth" });
    } else {
      element.scrollLeft += direction * amount;
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Desplazar ${ariaLabel} hacia la izquierda`}
        onClick={() => scrollByPage(-1)}
        className="absolute left-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface/95 text-ink-700 shadow-card transition-colors hover:bg-surface hover:text-ink-950 sm:grid"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>

      <div
        ref={scrollerRef}
        role="region"
        aria-label={ariaLabel}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-0.5 pb-2"
      >
        {children}
      </div>

      <button
        type="button"
        aria-label={`Desplazar ${ariaLabel} hacia la derecha`}
        onClick={() => scrollByPage(1)}
        className="absolute right-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface/95 text-ink-700 shadow-card transition-colors hover:bg-surface hover:text-ink-950 sm:grid"
      >
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}
