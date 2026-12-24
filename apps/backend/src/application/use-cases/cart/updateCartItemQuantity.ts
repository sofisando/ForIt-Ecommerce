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
  type VariantRepository,
} from "@forit/domain";
import { buildCartResponse } from "./cart-response.js";
import { resolveProductVariant } from "./resolve-cart-variant.js";

interface UpdateCartItemQuantityDeps {
  cartRepository: CartRepository;
  productRepository: ProductRepository;
  discountRepository: DiscountRepository;
  variantRepository: VariantRepository;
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
    variantRepository,
  }: UpdateCartItemQuantityDeps,
  { actor, dto }: UpdateCartItemQuantityPayload,
): Promise<CartResponseDTO> {
  const cart = await cartRepository.getCartByUserId(actor.userId);
  if (!cart) throw new CartNotFoundError();

  const variantId = dto.variantId ?? null;

  if (!cart.hasProduct(dto.productId, variantId)) {
    throw new CartItemNotFoundError();
  }

  const product = await productRepository.getById(dto.productId);
  if (!product) throw new ProductNotFoundError();

  const productVariants = await variantRepository.getByProductId(product.id);
  const resolved = resolveProductVariant(product, productVariants, variantId);

  if (dto.quantity > resolved.stock) {
    throw new InsufficientStockError(dto.productId);
  }

  cart.changeItemQuantity(dto.productId, dto.quantity, variantId);

  await cartRepository.save(cart);

  return buildCartResponse(
    cart,
    productRepository,
    discountRepository,
    variantRepository,
  );
}
