import type { CartResponseDTO } from "@app/DTOs/cart.dto.js";
import {
  Cart,
  ProductNotFoundError,
  priceCartWithDiscounts,
  type CartPricingResult,
  type DiscountRepository,
  type Product,
  type ProductRepository,
} from "@forit/domain";

export interface ResolvedCartPricing {
  productsMap: Map<string, Product>;
  pricing: CartPricingResult;
}

export async function resolveCartPricing(
  cart: Cart,
  productRepository: ProductRepository,
  discountRepository: DiscountRepository,
  now: Date = new Date(),
): Promise<ResolvedCartPricing> {
  const products = await productRepository.getByIds(
    cart.items.map((item) => item.productId),
  );

  const productsMap = new Map(products.map((product) => [product.id, product]));

  const discountItems = cart.items.map((item) => {
    const product = productsMap.get(item.productId);

    if (!product) {
      throw new ProductNotFoundError(item.productId);
    }

    return {
      productId: product.id,
      categoryId: product.categoryId,
      quantity: item.quantity,
      unitPrice: product.price.toNumber(),
    };
  });

  const discounts = await discountRepository.getActiveAt(now);
  const coupon = cart.couponCode
    ? await discountRepository.findByCode(cart.couponCode)
    : null;

  const pricing = priceCartWithDiscounts({
    items: discountItems,
    discounts,
    coupon,
    now,
  });

  return { productsMap, pricing };
}

export function toCartResponse(
  cart: Cart,
  { productsMap, pricing }: ResolvedCartPricing,
): CartResponseDTO {
  return {
    id: cart.id,
    userId: cart.userId,
    totalItems: cart.totalItems,
    subtotal: pricing.subtotal,
    offerDiscount: pricing.offerDiscount,
    couponDiscount: pricing.couponDiscount,
    discountTotal: pricing.discountTotal,
    total: pricing.total,
    couponCode: cart.couponCode,
    coupon: pricing.coupon
      ? {
          code: pricing.coupon.code,
          name: pricing.coupon.name,
          type: pricing.coupon.type,
          value: pricing.coupon.value,
          discount: pricing.coupon.discountAmount,
        }
      : null,
    items: pricing.items.map((item) => {
      const product = productsMap.get(item.productId);

      if (!product) {
        throw new ProductNotFoundError(item.productId);
      }

      return {
        productId: item.productId,
        quantity: item.quantity,
        name: product.name,
        imageUrl: product.imageUrl,
        stock: product.stock,
        originalPrice: item.originalUnitPrice,
        price: item.finalUnitPrice,
        originalSubtotal: item.originalSubtotal,
        subtotal: item.subtotal,
        discount: item.discountAmount,
        discountApplied: item.discountApplied,
      };
    }),
    createdAt: cart.createdAt,
    updatedAt: cart.updatedAt,
  };
}

export async function buildCartResponse(
  cart: Cart,
  productRepository: ProductRepository,
  discountRepository: DiscountRepository,
): Promise<CartResponseDTO> {
  const resolved = await resolveCartPricing(
    cart,
    productRepository,
    discountRepository,
  );

  return toCartResponse(cart, resolved);
}
