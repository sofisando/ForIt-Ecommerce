import type {
  Discount,
  DiscountRepository,
  PaginatedResult,
} from "@forit/domain";
import type { PaginationQueryDTO } from "@app/DTOs/index.js";
import { Prisma } from "@infra/generated/prisma/client.js";

interface GetPublicDiscountsDeps {
  discountRepository: DiscountRepository;
}

interface GetPublicDiscountsPayload {
  kind: "offer" | "coupon";
  dto: PaginationQueryDTO;
}

export async function getPublicDiscounts(
  { discountRepository }: GetPublicDiscountsDeps,
  { kind, dto }: GetPublicDiscountsPayload,
): Promise<PaginatedResult<Discount>> {
  const now = new Date();
  const filters: Prisma.DiscountWhereInput = {
    active: true,
    dateFrom: { lte: now },
    dateTo: { gte: now },
    code: kind === "coupon" ? { not: null } : null,
  };

  return discountRepository.getAll(filters, {
    skip: (dto.page - 1) * dto.limit,
    take: dto.limit,
  });
}
