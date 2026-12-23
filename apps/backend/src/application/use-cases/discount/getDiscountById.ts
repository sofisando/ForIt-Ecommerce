import {
  DiscountNotFoundError,
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  type Discount,
  type DiscountRepository,
} from "@forit/domain";

interface GetDiscountByIdDeps {
  discountRepository: DiscountRepository;
}

interface GetDiscountByIdPayload {
  actor: AuthenticatedUser;
  id: string;
}

export async function getDiscountById(
  { discountRepository }: GetDiscountByIdDeps,
  { actor, id }: GetDiscountByIdPayload,
): Promise<Discount> {
  if (actor.role !== UserRole.ADMIN) {
    throw new UnauthorizedError();
  }

  const discount = await discountRepository.getById(id);

  if (!discount) {
    throw new DiscountNotFoundError();
  }

  return discount;
}
