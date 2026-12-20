import { useCart } from "../hooks/use-cart";

export function CartBadge() {
  const { data } = useCart();
  const count = data?.totalItems ?? 0;

  if (count <= 0) return null;

  return (
    <span
      className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold leading-none text-white"
      aria-label={`${count} productos en el carrito`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
