import type { Money } from "../../ValueObjects/Money.js";
import { Variant } from "../variant.js";

export function variantMock(opts?: {
  id?: string;
  productId?: string;
  name?: string;
  price?: Money | null;
  stock?: number;
}): Variant {
  return new Variant({
    id: opts?.id ?? crypto.randomUUID(),
    productId: opts?.productId ?? crypto.randomUUID(),
    name: opts?.name ?? "Opción demo",
    price: opts?.price ?? null,
    stock: opts?.stock ?? 10,
  });
}
