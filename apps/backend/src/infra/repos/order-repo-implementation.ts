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
    return order.products.map((product) => {
      const discountApplied: Prisma.InputJsonObject | undefined =
        product.discountApplied
          ? {
              id: product.discountApplied.id,
              name: product.discountApplied.name,
              type: product.discountApplied.type,
              value: product.discountApplied.value,
              amount: product.discountApplied.amount,
            }
          : undefined;

      const variantSnapshot: Prisma.InputJsonObject | undefined = product.variant
        ? {
            id: product.variant.id,
            name: product.variant.name,
          }
        : undefined;

      const snapshot: Prisma.InputJsonObject = {
        productId: product.productId,
        name: product.name,
        imageUrl: product.imageUrl,
        unitPrice: product.price,
        originalUnitPrice: product.originalPrice ?? product.price,
        subtotal: product.subtotal,
        ...(variantSnapshot ? { variant: variantSnapshot } : {}),
        ...(discountApplied ? { discountApplied } : {}),
      };

      return {
        quantity: product.quantity,
        unitPrice: new Decimal(product.price),
        snapshot,
      };
    });
  }

  private toOrderData(order: Order) {
    const couponSnapshot: Prisma.InputJsonObject | undefined = order.coupon
      ? {
          code: order.coupon.code,
          name: order.coupon.name,
          type: order.coupon.type,
          value: order.coupon.value,
          amount: order.coupon.amount,
        }
      : undefined;

    return {
      id: order.id,
      userId: order.userId,
      subtotal: new Decimal(order.subtotal),
      offerDiscount: new Decimal(order.offerDiscount),
      couponDiscount: new Decimal(order.couponDiscount),
      couponCode: order.couponCode,
      ...(couponSnapshot ? { couponSnapshot } : {}),
      total: new Decimal(order.total),
      state: order.state,
      date: order.date,
    };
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
    const data = this.toOrderData(order);

    await this.db.order.upsert({
      where: { id: order.id },
      create: {
        ...data,
        items: {
          create: this.toItemsCreate(order),
        },
      },
      update: {
        subtotal: data.subtotal,
        offerDiscount: data.offerDiscount,
        couponDiscount: data.couponDiscount,
        couponCode: data.couponCode,
        total: data.total,
        state: data.state,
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
        if (product.variant) {
          const updated = await tx.variant.updateMany({
            where: {
              id: product.variant.id,
              productId: product.productId,
              stock: { gte: product.quantity },
            },
            data: {
              stock: { decrement: product.quantity },
            },
          });

          if (updated.count === 0) {
            throw new InsufficientStockError(product.productId);
          }

          continue;
        }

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
          ...this.toOrderData(order),
          items: {
            create: this.toItemsCreate(order),
          },
        },
      });

      await tx.cart.update({
        where: { id: cartId },
        data: {
          couponCode: null,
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

          if (item.variant) {
            await tx.variant.updateMany({
              where: { id: item.variant.id, productId: item.productId },
              data: { stock: { increment: item.quantity } },
            });
            continue;
          }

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
