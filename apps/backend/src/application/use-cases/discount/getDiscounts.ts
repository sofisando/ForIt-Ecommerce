import {
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  type Discount,
  type DiscountRepository,
  type PaginatedResult,
} from "@forit/domain";
import type { GetDiscountsDTO } from "@app/DTOs/index.js";
import { Prisma } from "@infra/generated/prisma/client.js";

interface GetDiscountsDeps {
  discountRepository: DiscountRepository;
}

interface GetDiscountsPayload {
  actor: AuthenticatedUser;
  dto: GetDiscountsDTO;
}

export async function getDiscounts(
  { discountRepository }: GetDiscountsDeps,
  { actor, dto }: GetDiscountsPayload,
): Promise<PaginatedResult<Discount>> {
  if (actor.role !== UserRole.ADMIN) {
    throw new UnauthorizedError();
  }

  const filters: Prisma.DiscountWhereInput = {};

  if (dto.search) {
    filters.name = {
      contains: dto.search,
      mode: "insensitive",
    };
  }

  if (dto.kind === "offer") {
    filters.code = null;
  } else if (dto.kind === "coupon") {
    filters.code = { not: null };
  }

  return discountRepository.getAll(filters, {
    skip: (dto.page - 1) * dto.limit,
    take: dto.limit,
  });
}
