import {
  Order,
  type CouponInOrder,
  type DiscountInOrder,
  type OrderState,
  type ProductInOrder,
  type VariantInOrder,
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
  originalUnitPrice?: number;
  subtotal?: number;
  variant?: VariantInOrder;
  discountApplied?: DiscountInOrder;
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
        originalPrice: snapshot.originalUnitPrice ?? unitPrice,
        quantity: item.quantity,
        subtotal: roundMoney(unitPrice * item.quantity),
        ...(snapshot.variant ? { variant: snapshot.variant } : {}),
        ...(snapshot.discountApplied
          ? { discountApplied: snapshot.discountApplied }
          : {}),
      };
    });

    const rawCoupon = prismaOrder.couponSnapshot;
    const coupon =
      rawCoupon && typeof rawCoupon === "object" && !Array.isArray(rawCoupon)
        ? (rawCoupon as unknown as CouponInOrder)
        : null;

    return new Order({
      id: prismaOrder.id,
      userId: prismaOrder.userId,
      products,
      branchId: null,
      subtotal: prismaOrder.subtotal.toNumber(),
      offerDiscount: prismaOrder.offerDiscount.toNumber(),
      couponDiscount: prismaOrder.couponDiscount.toNumber(),
      couponCode: prismaOrder.couponCode,
      coupon,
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
      subtotal: order.subtotal,
      offerDiscount: order.offerDiscount,
      couponDiscount: order.couponDiscount,
      discountTotal: order.discountTotal,
      couponCode: order.couponCode,
      coupon: order.coupon
        ? {
            code: order.coupon.code,
            name: order.coupon.name,
            type: order.coupon.type,
            value: order.coupon.value,
            amount: order.coupon.amount,
          }
        : null,
      total: order.total,
      date: order.date,
      items: order.products.map(
        (product): OrderItemResponseDTO => ({
          productId: product.productId,
          name: product.name,
          imageUrl: product.imageUrl,
          unitPrice: product.price,
          originalUnitPrice: product.originalPrice ?? product.price,
          discount: product.discountApplied?.amount ?? 0,
          discountApplied: product.discountApplied ?? null,
          quantity: product.quantity,
          subtotal: product.subtotal,
          ...(product.variant ? { variant: product.variant } : {}),
        }),
      ),
    };
  }
}
