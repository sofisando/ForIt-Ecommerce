import {
  InsufficientStockError,
  Order,
  OrderNotFoundError,
  OrderState,
  type CreateOrderFromCartInput,
  type OrderRepository,
  type PaginatedResult,
  type PaginationOptions,
} from "@forit/domain";
import {
  PrismaClient,
  type Prisma,
} from "@infra/generated/prisma/client.js";
import { OrderMapper } from "@infra/mappers/order.mapper.js";
import { Decimal } from "@infra/generated/prisma/internal/prismaNamespace.js";

const orderInclude = {
  items: true,
  user: { select: { name: true, email: true } },
} as const;

type OrderWithItems = Prisma.OrderGetPayload<{
  include: typeof orderInclude;
}>;

export class OrderRepositoryPrisma implements OrderRepository {
  private db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  private toItemsCreate(order: Order) {
    return order.products.map((product) => ({
      quantity: product.quantity,
      unitPrice: new Decimal(product.price),
      snapshot: {
        productId: product.productId,
        name: product.name,
        imageUrl: product.imageUrl,
        unitPrice: product.price,
        subtotal: product.subtotal,
      } satisfies Prisma.InputJsonObject,
    }));
  }

  async getById(id: string): Promise<Order | null> {
    const result = await this.db.order.findUnique({
      where: { id },
      include: orderInclude,
    });

    if (!result) return null;

    return OrderMapper.toDomain(result);
  }

  async getAll(
    filters: Prisma.OrderWhereInput,
    { skip, take }: PaginationOptions,
  ): Promise<PaginatedResult<Order>> {
    const [results, total] = await Promise.all([
      this.db.order.findMany({
        where: filters,
        orderBy: [{ date: "desc" }, { id: "desc" }],
        skip,
        take,
        include: orderInclude,
      }),
      this.db.order.count({ where: filters }),
    ]);

    return {
      items: results.map(OrderMapper.toDomain),
      total,
    };
  }

  async getByUserId(
    userId: string,
    pagination: PaginationOptions,
  ): Promise<PaginatedResult<Order>> {
    return this.getAll({ userId }, pagination);
  }

  async save(order: Order): Promise<void> {
    await this.db.order.upsert({
      where: { id: order.id },
      create: {
        id: order.id,
        userId: order.userId,
        total: new Decimal(order.total),
        state: order.state,
        date: order.date,
        items: {
          create: this.toItemsCreate(order),
        },
      },
      update: {
        total: new Decimal(order.total),
        state: order.state,
      },
    });
  }

  async delete(id: string): Promise<void> {
    await this.db.$transaction([
      this.db.orderItem.deleteMany({ where: { orderId: id } }),
      this.db.order.delete({ where: { id } }),
    ]);
  }

  async createFromCart({
    order,
    cartId,
  }: CreateOrderFromCartInput): Promise<Order> {
    return this.db.$transaction(async (tx) => {
      for (const product of order.products) {
        const updated = await tx.product.updateMany({
          where: {
            id: product.productId,
            stock: { gte: product.quantity },
          },
          data: {
            stock: { decrement: product.quantity },
          },
        });

        if (updated.count === 0) {
          throw new InsufficientStockError(product.productId);
        }
      }

      await tx.order.create({
        data: {
          id: order.id,
          userId: order.userId,
          total: new Decimal(order.total),
          state: order.state,
          date: order.date,
          items: {
            create: this.toItemsCreate(order),
          },
        },
      });

      await tx.cart.update({
        where: { id: cartId },
        data: {
          items: { deleteMany: {} },
        },
      });

      const created: OrderWithItems = await tx.order.findUniqueOrThrow({
        where: { id: order.id },
        include: orderInclude,
      });

      return OrderMapper.toDomain(created);
    });
  }

  async updateState(id: string, nextState: OrderState): Promise<Order> {
    return this.db.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id },
        include: orderInclude,
      });

      if (!existing) {
        throw new OrderNotFoundError();
      }

      const order = OrderMapper.toDomain(existing);
      const previousState = order.state;
      order.changeState(nextState);

      await tx.order.update({
        where: { id },
        data: { state: order.state },
      });

      if (
        order.state === OrderState.CANCELED &&
        previousState !== OrderState.CANCELED
      ) {
        for (const item of order.products) {
          if (!item.productId) continue;

          await tx.product.updateMany({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      return order;
    });
  }
}
