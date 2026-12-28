import type { CartResponseDTO } from "@app/DTOs/cart.dto.js";
import {
  Cart,
  ProductNotFoundError,
  priceCartWithDiscounts,
  type CartPricingResult,
  type DiscountRepository,
  type Product,
  type ProductRepository,
  type Variant,
  type VariantRepository,
} from "@forit/domain";
import { resolveProductVariant } from "./resolve-cart-variant.js";

export interface ResolvedCartPricing {
  productsMap: Map<string, Product>;
  variantsByProduct: Map<string, Variant[]>;
  pricing: CartPricingResult;
}

export async function resolveCartPricing(
  cart: Cart,
  productRepository: ProductRepository,
  discountRepository: DiscountRepository,
  variantRepository: VariantRepository,
  now: Date = new Date(),
): Promise<ResolvedCartPricing> {
  const productIds = [...new Set(cart.items.map((item) => item.productId))];
  const products = await productRepository.getByIds(productIds);

  const productsMap = new Map(products.map((product) => [product.id, product]));
  const variants = await variantRepository.getByProductIds(productIds);
  const variantsByProduct = new Map<string, Variant[]>();

  for (const variant of variants) {
    const list = variantsByProduct.get(variant.productId) ?? [];
    list.push(variant);
    variantsByProduct.set(variant.productId, list);
  }

  const discountItems = cart.items.map((item) => {
    const product = productsMap.get(item.productId);

    if (!product) {
      throw new ProductNotFoundError(item.productId);
    }

    const resolved = resolveProductVariant(
      product,
      variantsByProduct.get(product.id) ?? [],
      item.variantId,
    );

    return {
      productId: product.id,
      variantId: item.variantId,
      categoryId: product.categoryId,
      quantity: item.quantity,
      unitPrice: resolved.unitPrice,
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

  return { productsMap, variantsByProduct, pricing };
}

export function toCartResponse(
  cart: Cart,
  { productsMap, variantsByProduct, pricing }: ResolvedCartPricing,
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
    items: pricing.items.map((item, index) => {
      const product = productsMap.get(item.productId);
      const cartItem = cart.items[index];

      if (!product) {
        throw new ProductNotFoundError(item.productId);
      }

      const variant = cartItem?.variantId
        ? (variantsByProduct.get(item.productId) ?? []).find(
            (variant) => variant.id === cartItem.variantId,
          ) ?? null
        : null;

      return {
        productId: item.productId,
        quantity: item.quantity,
        name: product.name,
        imageUrl: variant?.imageUrl ?? product.imageUrl,
        stock: variant ? variant.stock : product.stock,
        originalPrice: item.originalUnitPrice,
        price: item.finalUnitPrice,
        originalSubtotal: item.originalSubtotal,
        subtotal: item.subtotal,
        discount: item.discountAmount,
        discountApplied: item.discountApplied,
        ...(variant
          ? {
              variantId: variant.id,
              variant: { id: variant.id, name: variant.name },
            }
          : {}),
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
  variantRepository: VariantRepository,
): Promise<CartResponseDTO> {
  const resolved = await resolveCartPricing(
    cart,
    productRepository,
    discountRepository,
    variantRepository,
  );

  return toCartResponse(cart, resolved);
}
