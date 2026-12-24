import { ShoppingBag } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/use-auth";
import { Button } from "@/shared/ui/button";
import { Spinner } from "@/shared/ui/spinner";
import { useAddToCart } from "../hooks/use-cart";

interface AddToCartButtonProps {
  productId: string;
  variantId?: string | null;
  stock?: number;
  quantity?: number;
}

export function AddToCartButton({
  productId,
  variantId,
  stock,
  quantity = 1,
}: AddToCartButtonProps) {
  const { status, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const addToCart = useAddToCart();

  if (status === "authenticated" && user?.role === "ADMIN") {
    return null;
  }

  if (status === "loading") {
    return (
      <Button size="lg" disabled>
        <Spinner className="h-4 w-4 text-white" />
        Cargando...
      </Button>
    );
  }

  if (status !== "authenticated" || !user) {
    const from = `${location.pathname}${location.search}`;

    return (
      <Button
        size="lg"
        onClick={() =>
          navigate(`/login?from=${encodeURIComponent(from)}`)
        }
      >
        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
        Ingresar para comprar
      </Button>
    );
  }

  if (stock !== undefined && stock <= 0) {
    return (
      <Button size="lg" disabled>
        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
        Sin stock
      </Button>
    );
  }

  return (
    <Button
      size="lg"
      disabled={addToCart.isPending}
      onClick={() => addToCart.mutate({ productId, quantity, variantId })}
    >
      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
      {addToCart.isPending ? "Agregando..." : "Agregar al carrito"}
    </Button>
  );
}
