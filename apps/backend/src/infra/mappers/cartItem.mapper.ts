import { CartItem } from "@forit/domain";
import { CartItem as PrismaCartItem } from "@infra/generated/prisma/client.js";

export class CartItemMapper {
  static toDomain(item: PrismaCartItem): CartItem {
    return new CartItem(item.id, item.productId, item.quantity, item.variantId);
  }

  static toPrisma(item: CartItem) {
    return {
      id: item.id,
      productId: item.productId,
      variantId: item.variantId,
      quantity: item.quantity,
    };
  }
}
