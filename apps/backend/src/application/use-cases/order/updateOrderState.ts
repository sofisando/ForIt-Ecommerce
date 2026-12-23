import {
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  type Order,
  type OrderRepository,
} from "@forit/domain";
import type { UpdateOrderStateDTO } from "@app/DTOs/index.js";

interface UpdateOrderStateDeps {
  orderRepository: OrderRepository;
}

interface UpdateOrderStatePayload {
  actor: AuthenticatedUser;
  id: string;
  dto: UpdateOrderStateDTO;
}

export async function updateOrderState(
  { orderRepository }: UpdateOrderStateDeps,
  { actor, id, dto }: UpdateOrderStatePayload,
): Promise<Order> {
  if (actor.role !== UserRole.ADMIN) {
    throw new UnauthorizedError();
  }

  return orderRepository.updateState(id, dto.state);
}
