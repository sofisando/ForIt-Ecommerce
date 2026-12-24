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
  type VariantRepository,
} from "@forit/domain";
import { buildCartResponse } from "./cart-response.js";
import { resolveProductVariant } from "./resolve-cart-variant.js";

interface AddItemToCartDeps {
  cartRepository: CartRepository;
  productRepository: ProductRepository;
  discountRepository: DiscountRepository;
  variantRepository: VariantRepository;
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
    variantRepository,
  }: AddItemToCartDeps,
  { actor, dto }: AddItemToCartPayload,
): Promise<CartResponseDTO> {
  const cart = await cartRepository.getCartByUserId(actor.userId);
  if (!cart) throw new CartNotFoundError();

  const product = await productRepository.getById(dto.productId);
  if (!product) throw new ProductNotFoundError();

  const variantId = dto.variantId ?? null;
  const productVariants = await variantRepository.getByProductId(product.id);
  const resolved = resolveProductVariant(product, productVariants, variantId);

  const existingItem = cart.items.find((item) =>
    item.matches(dto.productId, variantId),
  );
  const nextQuantity = (existingItem?.quantity ?? 0) + dto.quantity;

  if (nextQuantity > resolved.stock) {
    throw new InsufficientStockError(dto.productId);
  }

  const item = new CartItem(
    crypto.randomUUID(),
    dto.productId,
    dto.quantity,
    variantId,
  );
  cart.addItem(item);

  await cartRepository.save(cart);

  return buildCartResponse(
    cart,
    productRepository,
    discountRepository,
    variantRepository,
  );
}
