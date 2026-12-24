import {
  InvalidVariantError,
  VariantNotFoundError,
  type Product,
  type Variant,
} from "@forit/domain";

export interface ResolvedPurchasableLine {
  variant: Variant | null;
  unitPrice: number;
  stock: number;
}

export function resolveProductVariant(
  product: Product,
  productVariants: Variant[],
  variantId: string | null,
): ResolvedPurchasableLine {
  if (productVariants.length === 0) {
    if (variantId) {
      throw new VariantNotFoundError();
    }

    return {
      variant: null,
      unitPrice: product.price.toNumber(),
      stock: product.stock,
    };
  }

  if (!variantId) {
    throw new InvalidVariantError("Variant selection is required");
  }

  const variant = productVariants.find(
    (item) => item.id === variantId && item.productId === product.id,
  );

  if (!variant) {
    throw new VariantNotFoundError();
  }

  return {
    variant,
    unitPrice: (variant.price ?? product.price).toNumber(),
    stock: variant.stock,
  };
}
