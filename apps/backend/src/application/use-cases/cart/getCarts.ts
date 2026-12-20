//este caso de uso es para autorizar al administrador y obtener los carritos, plenamente para tareas de administración.

import {
  Cart,
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  type CartRepository,
} from "@forit/domain";
import { Prisma } from "@infra/generated/prisma/client.js";
import { GetCartsDTO, PaginatedResponseDTO } from "@app/DTOs/index.js";

interface GetCartsDeps {
  cartRepository: CartRepository;
}

interface GetCartsPayload {
  actor: AuthenticatedUser;
  dto: GetCartsDTO;
}

export async function getCarts(
  { cartRepository }: GetCartsDeps,
  { actor, dto }: GetCartsPayload,
): Promise<PaginatedResponseDTO<Cart>> {
  if (actor.role !== UserRole.ADMIN) {
    throw new UnauthorizedError();
  }

  const filters: Prisma.CartWhereInput = {};

  const { items, total } = await cartRepository.getAll(filters, {
    skip: (dto.page - 1) * dto.limit,
    take: dto.limit,
  });

  return {
    items,
    total,
    page: dto.page,
    limit: dto.limit,
  };
}
