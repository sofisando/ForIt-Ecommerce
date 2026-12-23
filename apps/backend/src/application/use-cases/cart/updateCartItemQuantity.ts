import type {
  CartResponseDTO,
  UpdateCartItemDTO,
} from "@app/DTOs/cart.dto.js";
import {
  CartItemNotFoundError,
  CartNotFoundError,
  InsufficientStockError,
  ProductNotFoundError,
  type AuthenticatedUser,
  type CartRepository,
  type DiscountRepository,
  type ProductRepository,
} from "@forit/domain";
import { buildCartResponse } from "./cart-response.js";

interface UpdateCartItemQuantityDeps {
  cartRepository: CartRepository;
  productRepository: ProductRepository;
  discountRepository: DiscountRepository;
}

interface UpdateCartItemQuantityPayload {
  actor: AuthenticatedUser;
  dto: UpdateCartItemDTO;
}

export async function updateCartItemQuantity(
  {
    cartRepository,
    productRepository,
    discountRepository,
  }: UpdateCartItemQuantityDeps,
  { actor, dto }: UpdateCartItemQuantityPayload,
): Promise<CartResponseDTO> {
  const cart = await cartRepository.getCartByUserId(actor.userId);
  if (!cart) throw new CartNotFoundError();

  if (!cart.hasProduct(dto.productId)) {
    throw new CartItemNotFoundError();
  }

  const product = await productRepository.getById(dto.productId);
  if (!product) throw new ProductNotFoundError();

  if (dto.quantity > product.stock) {
    throw new InsufficientStockError(dto.productId);
  }

  cart.changeItemQuantity(dto.productId, dto.quantity);

  await cartRepository.save(cart);

  return buildCartResponse(cart, productRepository, discountRepository);
}
