import { Heart } from "lucide-react";
import type { MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/use-auth";
import type { Product } from "@/shared/api/types";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { useFavorites, useToggleFavorite } from "../hooks/use-favorites";

interface FavoriteButtonProps {
  product: Product;
  variant?: "icon" | "button";
  className?: string;
}

export function FavoriteButton({
  product,
  variant = "icon",
  className,
}: FavoriteButtonProps) {
  const { status, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const favoritesQuery = useFavorites();
  const toggleFavorite = useToggleFavorite();
  const isFavorite =
    favoritesQuery.data?.some((item) => item.id === product.id) ?? false;

  if (status === "authenticated" && user?.role === "ADMIN") {
    return null;
  }

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (status !== "authenticated" || !user) {
      const from = `${location.pathname}${location.search}`;
      navigate(`/login?from=${encodeURIComponent(from)}`);
      return;
    }

    toggleFavorite.mutate({ product, isFavorite });
  };

  if (variant === "button") {
    return (
      <Button
        type="button"
        variant="secondary"
        size="lg"
        className={className}
        aria-pressed={isFavorite}
        disabled={toggleFavorite.isPending}
        onClick={handleClick}
      >
        <Heart
          className={cn(
            "h-4 w-4",
            isFavorite && "fill-red-500 text-red-500",
          )}
          aria-hidden="true"
        />
        {isFavorite ? "Quitar de favoritos" : "Guardar en favoritos"}
      </Button>
    );
  }

  return (
    <button
      type="button"
      aria-label={
        isFavorite
          ? `Quitar ${product.name} de favoritos`
          : `Agregar ${product.name} a favoritos`
      }
      aria-pressed={isFavorite}
      disabled={toggleFavorite.isPending}
      onClick={handleClick}
      className={cn(
        "grid h-9 w-9 place-items-center rounded-full border border-line bg-surface/90 text-ink-600 shadow-sm backdrop-blur transition-colors hover:text-red-600 disabled:opacity-60",
        className,
      )}
    >
      <Heart
        className={cn(
          "h-4 w-4",
          isFavorite && "fill-red-500 text-red-500",
        )}
        aria-hidden="true"
      />
    </button>
  );
}
