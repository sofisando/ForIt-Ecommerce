import {
  DiscountNotFoundError,
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  type DiscountRepository,
} from "@forit/domain";

interface DeleteDiscountDeps {
  discountRepository: DiscountRepository;
}

interface DeleteDiscountPayload {
  actor: AuthenticatedUser;
  id: string;
}

export async function deleteDiscount(
  { discountRepository }: DeleteDiscountDeps,
  { actor, id }: DeleteDiscountPayload,
): Promise<void> {
  if (actor.role !== UserRole.ADMIN) {
    throw new UnauthorizedError();
  }

  const existing = await discountRepository.getById(id);

  if (!existing) {
    throw new DiscountNotFoundError();
  }

  await discountRepository.delete(id);
}
