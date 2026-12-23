import {
  Order,
  type OrderState,
  type ProductInOrder,
} from "@forit/domain";
import type { OrderItemResponseDTO, OrderResponseDTO } from "@app/DTOs/index.js";
import { Prisma } from "@infra/generated/prisma/client.js";

type PrismaOrderWithItems = Prisma.OrderGetPayload<{
  include: {
    items: true;
    user: { select: { name: true; email: true } };
  };
}>;

type OrderItemSnapshot = {
  productId?: string;
  name?: string;
  imageUrl?: string;
  unitPrice?: number;
  subtotal?: number;
};

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export class OrderMapper {
  static toDomain(prismaOrder: PrismaOrderWithItems): Order {
    const products: ProductInOrder[] = prismaOrder.items.map((item) => {
      const snapshot = (item.snapshot ?? {}) as OrderItemSnapshot;
      const unitPrice = item.unitPrice.toNumber();

      return {
        productId: snapshot.productId ?? "",
        name: snapshot.name ?? "",
        imageUrl: snapshot.imageUrl ?? "",
        price: unitPrice,
        quantity: item.quantity,
        subtotal: roundMoney(unitPrice * item.quantity),
      };
    });

    return new Order({
      id: prismaOrder.id,
      userId: prismaOrder.userId,
      products,
      branchId: null,
      total: prismaOrder.total.toNumber(),
      state: prismaOrder.state as OrderState,
      date: prismaOrder.date,
      customer: prismaOrder.user
        ? { name: prismaOrder.user.name, email: prismaOrder.user.email }
        : undefined,
    });
  }

  static toResponseDTO(order: Order): OrderResponseDTO {
    return {
      id: order.id,
      userId: order.userId,
      customerName: order.customer?.name ?? "",
      customerEmail: order.customer?.email ?? "",
      state: order.state,
      total: order.total,
      date: order.date,
      items: order.products.map(
        (product): OrderItemResponseDTO => ({
          productId: product.productId,
          name: product.name,
          imageUrl: product.imageUrl,
          unitPrice: product.price,
          quantity: product.quantity,
          subtotal: product.subtotal,
        }),
      ),
    };
  }
}
