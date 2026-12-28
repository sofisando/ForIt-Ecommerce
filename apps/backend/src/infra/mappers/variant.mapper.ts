import { Money, Variant } from "@forit/domain";
import { Variant as PrismaVariant } from "@infra/generated/prisma/client.js";
import { Decimal } from "@infra/generated/prisma/internal/prismaNamespace.js";

export class VariantMapper {
  static toDomain(row: PrismaVariant): Variant {
    return new Variant({
      id: row.id,
      productId: row.productId,
      name: row.name,
      price: row.price === null ? null : new Money(row.price.toNumber()),
      stock: row.stock,
      imageUrl: row.imageUrl ?? null,
      imagePublicId: row.imagePublicId ?? null,
    });
  }

  static toPrisma(variant: Variant) {
    return {
      id: variant.id,
      productId: variant.productId,
      name: variant.name,
      price:
        variant.price === null
          ? null
          : new Decimal(variant.price.toNumber()),
      stock: variant.stock,
      imageUrl: variant.imageUrl,
      imagePublicId: variant.imagePublicId,
    };
  }
}
