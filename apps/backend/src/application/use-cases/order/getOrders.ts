import {
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  type Order,
  type OrderRepository,
} from "@forit/domain";
import { Prisma } from "@infra/generated/prisma/client.js";
import type {
  GetOrdersDTO,
  PaginatedResponseDTO,
} from "@app/DTOs/index.js";

interface GetOrdersDeps {
  orderRepository: OrderRepository;
}

interface GetOrdersPayload {
  actor: AuthenticatedUser;
  dto: GetOrdersDTO;
}

export async function getOrders(
  { orderRepository }: GetOrdersDeps,
  { actor, dto }: GetOrdersPayload,
): Promise<PaginatedResponseDTO<Order>> {
  if (actor.role !== UserRole.ADMIN) {
    throw new UnauthorizedError();
  }

  const filters: Prisma.OrderWhereInput = {};

  if (dto.state) {
    filters.state = dto.state;
  }

  const { items, total } = await orderRepository.getAll(filters, {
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
