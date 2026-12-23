import type { AddItemToCartDTO, CartResponseDTO } from "@app/DTOs/cart.dto.js";
import {
  CartItem,
  CartNotFoundError,
  InsufficientStockError,
  ProductNotFoundError,
  type AuthenticatedUser,
  type CartRepository,
  type DiscountRepository,
  type ProductRepository,
} from "@forit/domain";
import { buildCartResponse } from "./cart-response.js";

interface AddItemToCartDeps {
  cartRepository: CartRepository;
  productRepository: ProductRepository;
  discountRepository: DiscountRepository;
}

interface AddItemToCartPayload {
  actor: AuthenticatedUser;
  dto: AddItemToCartDTO;
}

export async function addItemToCart(
  {
    cartRepository,
    productRepository,
    discountRepository,
  }: AddItemToCartDeps,
  { actor, dto }: AddItemToCartPayload,
): Promise<CartResponseDTO> {
  const cart = await cartRepository.getCartByUserId(actor.userId);
  if (!cart) throw new CartNotFoundError();

  const product = await productRepository.getById(dto.productId);
  if (!product) throw new ProductNotFoundError();

  const existingItem = cart.items.find(
    (item) => item.productId === dto.productId,
  );
  const nextQuantity = (existingItem?.quantity ?? 0) + dto.quantity;

  if (nextQuantity > product.stock) {
    throw new InsufficientStockError(dto.productId);
  }

  const item = new CartItem(crypto.randomUUID(), dto.productId, dto.quantity);
  cart.addItem(item);

  await cartRepository.save(cart);

  return buildCartResponse(cart, productRepository, discountRepository);
}
