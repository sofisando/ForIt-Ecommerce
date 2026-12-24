import type { CartResponseDTO } from "@app/DTOs/cart.dto.js";
import {
  CartNotFoundError,
  type AuthenticatedUser,
  type CartRepository,
  type DiscountRepository,
  type ProductRepository,
  type VariantRepository,
} from "@forit/domain";
import { buildCartResponse } from "./cart-response.js";

interface ClearCartDeps {
  cartRepository: CartRepository;
  productRepository: ProductRepository;
  discountRepository: DiscountRepository;
  variantRepository: VariantRepository;
}

interface ClearCartPayload {
  actor: AuthenticatedUser;
}

export async function clearCart(
  {
    cartRepository,
    productRepository,
    discountRepository,
    variantRepository,
  }: ClearCartDeps,
  { actor }: ClearCartPayload,
): Promise<CartResponseDTO> {
  const cart = await cartRepository.getCartByUserId(actor.userId);
  if (!cart) throw new CartNotFoundError();

  cart.clear();
  cart.removeCoupon();

  await cartRepository.save(cart);

  return buildCartResponse(
    cart,
    productRepository,
    discountRepository,
    variantRepository,
  );
}
