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

interface GetCartByUserIdDeps {
  cartRepository: CartRepository;
  productRepository: ProductRepository;
  discountRepository: DiscountRepository;
  variantRepository: VariantRepository;
}

interface GetCartByUserIdPayload {
  actor: AuthenticatedUser;
}

export async function getCartByUserId(
  {
    cartRepository,
    productRepository,
    discountRepository,
    variantRepository,
  }: GetCartByUserIdDeps,
  { actor }: GetCartByUserIdPayload,
): Promise<CartResponseDTO> {
  const cart = await cartRepository.getCartByUserId(actor.userId);

  if (!cart) {
    throw new CartNotFoundError();
  }

  return buildCartResponse(
    cart,
    productRepository,
    discountRepository,
    variantRepository,
  );
}
