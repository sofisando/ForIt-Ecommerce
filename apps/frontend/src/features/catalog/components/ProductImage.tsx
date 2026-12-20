import { ImageOff } from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/lib/cn";

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function ProductImage({ src, alt, className }: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;

  if (!src || failed) {
    return (
      <div
        className={cn(
          "grid h-full w-full place-items-center bg-linear-to-br from-ink-100 via-ink-50 to-brand-50 text-ink-400",
          className,
        )}
        role="img"
        aria-label={`Sin imagen de ${alt}`}
      >
        <ImageOff className="h-8 w-8" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={cn("h-full w-full object-cover", className)}
    />
  );
}
