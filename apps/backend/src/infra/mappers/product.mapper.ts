import {
  Product,
  findBestOfferForItem,
  type Discount,
  type Variant,
} from "@forit/domain";
import {
  ProductDiscountDTO,
  ProductResponseDTO,
  ProductVariantResponseDTO,
} from "@app/DTOs/index.js";
import { Money } from "@forit/domain/dist/ValueObjects/Money.js";
import { Product as PrismaProduct } from "@infra/generated/prisma/client.js";
import { Decimal } from "@infra/generated/prisma/internal/prismaNamespace.js";

interface ProductResponseOptions {
  variants?: Variant[];
  discounts?: Discount[];
  now?: Date;
}

export class ProductMapper {
  static toDomain(prismaProduct: PrismaProduct): Product {
    return new Product(
      prismaProduct.id,
      prismaProduct.name,
      prismaProduct.description,
      prismaProduct.imageUrl,
      new Money(prismaProduct.price.toNumber()),
      prismaProduct.categoryId,
      prismaProduct.stock,
      prismaProduct.imagePublicId ?? null,
    );
  }

  static toPrisma(product: Product) {
    return {
      id: product.id,
      name: product.name,
      description: product.description,
      imageUrl: product.imageUrl,
      imagePublicId: product.imagePublicId,
      price: new Decimal(product.price.toNumber()),
      stock: product.stock,
      categoryId: product.categoryId,
    };
  }

  private static toDiscountDTO(
    offer: ReturnType<typeof findBestOfferForItem>,
  ): ProductDiscountDTO | null {
    return offer
      ? {
          id: offer.discount.id,
          name: offer.discount.name,
          type: offer.discount.type,
          value: offer.discount.value,
        }
      : null;
  }

  static toResponseDTO(
    product: Product,
    { variants = [], discounts = [], now = new Date() }: ProductResponseOptions = {},
  ): ProductResponseDTO {
    const basePrice = product.price.toNumber();

    const variantDTOs: ProductVariantResponseDTO[] = variants
      .filter((variant) => variant.productId === product.id)
      .map((variant) => {
        const effectivePrice =
          variant.price !== null ? variant.price.toNumber() : basePrice;
        const bestOffer = findBestOfferForItem({
          discounts,
          productId: product.id,
          categoryId: product.categoryId,
          unitPrice: effectivePrice,
          now,
        });

        return {
          id: variant.id,
          name: variant.name,
          price: variant.price !== null ? variant.price.toNumber() : null,
          effectivePrice,
          finalPrice: bestOffer ? bestOffer.finalUnitPrice : effectivePrice,
          discount: ProductMapper.toDiscountDTO(bestOffer),
          stock: variant.stock,
          imageUrl: variant.imageUrl,
        };
      });

    if (variantDTOs.length === 0) {
      const bestOffer = findBestOfferForItem({
        discounts,
        productId: product.id,
        categoryId: product.categoryId,
        unitPrice: basePrice,
        now,
      });

      return {
        id: product.id,
        name: product.name,
        description: product.description,
        imageUrl: product.imageUrl,
        price: basePrice,
        finalPrice: bestOffer ? bestOffer.finalUnitPrice : basePrice,
        discount: ProductMapper.toDiscountDTO(bestOffer),
        stock: product.stock,
        categoryId: product.categoryId,
        variants: [],
      };
    }

    const cheapest = [...variantDTOs].sort(
      (a, b) =>
        a.finalPrice - b.finalPrice ||
        a.name.localeCompare(b.name) ||
        a.id.localeCompare(b.id),
    )[0]!;

    return {
      id: product.id,
      name: product.name,
      description: product.description,
      imageUrl: product.imageUrl,
      price: basePrice,
      finalPrice: cheapest.finalPrice,
      discount: cheapest.discount,
      stock: variantDTOs.reduce((sum, variant) => sum + variant.stock, 0),
      categoryId: product.categoryId,
      variants: variantDTOs,
    };
  }
}
