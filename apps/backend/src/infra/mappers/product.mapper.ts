import { Product, type BestOfferResult } from "@forit/domain";
import { ProductResponseDTO } from "@app/DTOs/index.js";
import { Money } from "@forit/domain/dist/ValueObjects/Money.js";
import { Product as PrismaProduct } from "@infra/generated/prisma/client.js";
import { Decimal } from "@infra/generated/prisma/internal/prismaNamespace.js";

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
    );
  }

  static toPrisma(product: Product) {
    return {
      id: product.id,
      name: product.name,
      description: product.description,
      imageUrl: product.imageUrl,
      price: new Decimal(product.price.toNumber()),
      stock: product.stock,
      categoryId: product.categoryId,
    };
  }

  static toResponseDTO(
    product: Product,
    bestOffer?: BestOfferResult | null,
  ): ProductResponseDTO {
    const price = product.price.toNumber();

    return {
      id: product.id,
      name: product.name,
      description: product.description,
      imageUrl: product.imageUrl,
      price,
      finalPrice: bestOffer ? bestOffer.finalUnitPrice : price,
      discount: bestOffer
        ? {
            id: bestOffer.discount.id,
            name: bestOffer.discount.name,
            type: bestOffer.discount.type,
            value: bestOffer.discount.value,
          }
        : null,
      stock: product.stock,
      categoryId: product.categoryId,
    };
  }
}
