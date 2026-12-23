import { Discount, type DiscountType } from "@forit/domain";
import type { DiscountResponseDTO } from "@app/DTOs/index.js";
import { Prisma } from "@infra/generated/prisma/client.js";
import { Decimal } from "@infra/generated/prisma/internal/prismaNamespace.js";

type PrismaDiscountWithRelations = Prisma.DiscountGetPayload<{
  include: {
    products: { select: { id: true } };
    categories: { select: { id: true } };
  };
}>;

export class DiscountMapper {
  static toDomain(prismaDiscount: PrismaDiscountWithRelations): Discount {
    return new Discount({
      id: prismaDiscount.id,
      name: prismaDiscount.name,
      type: prismaDiscount.type as DiscountType,
      value: prismaDiscount.value.toNumber(),
      code: prismaDiscount.code,
      productsApplied: prismaDiscount.products.map((product) => product.id),
      categoriesApplied: prismaDiscount.categories.map(
        (category) => category.id,
      ),
      active: prismaDiscount.active,
      dateFrom: prismaDiscount.dateFrom,
      dateTo: prismaDiscount.dateTo,
    });
  }

  static toPrisma(discount: Discount) {
    return {
      id: discount.id,
      name: discount.name,
      type: discount.type,
      value: new Decimal(discount.value),
      code: discount.code,
      active: discount.active,
      dateFrom: discount.dateFrom,
      dateTo: discount.dateTo,
    };
  }

  static toResponseDTO(discount: Discount): DiscountResponseDTO {
    return {
      id: discount.id,
      name: discount.name,
      type: discount.type,
      value: discount.value,
      code: discount.code,
      active: discount.active,
      dateFrom: discount.dateFrom,
      dateTo: discount.dateTo,
      productsApplied: [...discount.productsApplied],
      categoriesApplied: [...discount.categoriesApplied],
    };
  }
}
