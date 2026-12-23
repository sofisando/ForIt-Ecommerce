import type { Order, OrderState } from "../entities/order.js";
import type {
  PaginatedResult,
  PaginationOptions,
  Repository,
} from "../utils/index.js";

export interface CreateOrderFromCartInput {
  order: Order;
  cartId: string;
}

export interface OrderRepository extends Repository<Order> {
  getByUserId: (
    userId: string,
    pagination: PaginationOptions,
  ) => Promise<PaginatedResult<Order>>;
  createFromCart: (input: CreateOrderFromCartInput) => Promise<Order>;
  updateState: (id: string, state: OrderState) => Promise<Order>;
}
