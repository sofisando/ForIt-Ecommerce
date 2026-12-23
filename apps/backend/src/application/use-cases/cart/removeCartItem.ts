import type {
  CartResponseDTO,
  RemoveCartItemDTO,
} from "@app/DTOs/cart.dto.js";
import {
  CartItemNotFoundError,
  CartNotFoundError,
  type AuthenticatedUser,
  type CartRepository,
  type DiscountRepository,
  type ProductRepository,
} from "@forit/domain";
import { buildCartResponse } from "./cart-response.js";

interface RemoveCartItemDeps {
  cartRepository: CartRepository;
  productRepository: ProductRepository;
  discountRepository: DiscountRepository;
}

interface RemoveCartItemPayload {
  actor: AuthenticatedUser;
  dto: RemoveCartItemDTO;
}

export async function removeCartItem(
  {
    cartRepository,
    productRepository,
    discountRepository,
  }: RemoveCartItemDeps,
  { actor, dto }: RemoveCartItemPayload,
): Promise<CartResponseDTO> {
  const cart = await cartRepository.getCartByUserId(actor.userId);
  if (!cart) throw new CartNotFoundError();

  if (!cart.hasProduct(dto.productId)) {
    throw new CartItemNotFoundError();
  }

  cart.removeItem(dto.productId);

  await cartRepository.save(cart);

  return buildCartResponse(cart, productRepository, discountRepository);
}
