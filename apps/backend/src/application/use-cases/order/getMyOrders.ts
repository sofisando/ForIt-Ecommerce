import {
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  type Order,
  type OrderRepository,
} from "@forit/domain";
import type {
  GetOrdersDTO,
  PaginatedResponseDTO,
} from "@app/DTOs/index.js";

interface GetMyOrdersDeps {
  orderRepository: OrderRepository;
}

interface GetMyOrdersPayload {
  actor: AuthenticatedUser;
  dto: GetOrdersDTO;
}

export async function getMyOrders(
  { orderRepository }: GetMyOrdersDeps,
  { actor, dto }: GetMyOrdersPayload,
): Promise<PaginatedResponseDTO<Order>> {
  if (actor.role !== UserRole.CLIENT) {
    throw new UnauthorizedError();
  }

  const { items, total } = await orderRepository.getByUserId(actor.userId, {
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
