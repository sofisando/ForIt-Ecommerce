import type { ApplyCouponDTO, CartResponseDTO } from "@app/DTOs/index.js";
import {
  CartNotFoundError,
  InvalidCouponError,
  type AuthenticatedUser,
  type CartRepository,
  type DiscountRepository,
  type ProductRepository,
  type VariantRepository,
} from "@forit/domain";
import {
  buildCartResponse,
  resolveCartPricing,
  toCartResponse,
} from "./cart-response.js";

interface ApplyCouponDeps {
  cartRepository: CartRepository;
  productRepository: ProductRepository;
  discountRepository: DiscountRepository;
  variantRepository: VariantRepository;
}

interface ApplyCouponPayload {
  actor: AuthenticatedUser;
  dto: ApplyCouponDTO;
}

export async function applyCoupon(
  {
    cartRepository,
    productRepository,
    discountRepository,
    variantRepository,
  }: ApplyCouponDeps,
  { actor, dto }: ApplyCouponPayload,
): Promise<CartResponseDTO> {
  const cart = await cartRepository.getCartByUserId(actor.userId);
  if (!cart) throw new CartNotFoundError();

  const now = new Date();
  const code = dto.code.trim().toUpperCase();
  const coupon = await discountRepository.findByCode(code);

  if (!coupon || coupon.code === null || !coupon.isValidAt(now)) {
    throw new InvalidCouponError();
  }

  cart.applyCoupon(code);

  const resolved = await resolveCartPricing(
    cart,
    productRepository,
    discountRepository,
    variantRepository,
    now,
  );

  if (!resolved.pricing.coupon) {
    throw new InvalidCouponError();
  }

  await cartRepository.save(cart);

  return toCartResponse(cart, resolved);
}

export async function removeCouponFromCart(
  {
    cartRepository,
    productRepository,
    discountRepository,
    variantRepository,
  }: ApplyCouponDeps,
  { actor }: { actor: AuthenticatedUser },
): Promise<CartResponseDTO> {
  const cart = await cartRepository.getCartByUserId(actor.userId);
  if (!cart) throw new CartNotFoundError();

  cart.removeCoupon();
  await cartRepository.save(cart);

  return buildCartResponse(
    cart,
    productRepository,
    discountRepository,
    variantRepository,
  );
}
