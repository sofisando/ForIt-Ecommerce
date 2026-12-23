import {
  OrderNotFoundError,
  UserRole,
  type AuthenticatedUser,
  type Order,
  type OrderRepository,
} from "@forit/domain";

interface GetOrderByIdDeps {
  orderRepository: OrderRepository;
}

interface GetOrderByIdPayload {
  actor: AuthenticatedUser;
  id: string;
}

export async function getOrderById(
  { orderRepository }: GetOrderByIdDeps,
  { actor, id }: GetOrderByIdPayload,
): Promise<Order> {
  const order = await orderRepository.getById(id);

  if (!order) {
    throw new OrderNotFoundError();
  }

  if (actor.role !== UserRole.ADMIN && order.userId !== actor.userId) {
    throw new OrderNotFoundError();
  }

  return order;
}
