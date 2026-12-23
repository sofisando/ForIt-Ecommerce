import type { CartResponseDTO } from "@app/DTOs/cart.dto.js";
import {
  Cart,
  ProductNotFoundError,
  type ProductRepository,
} from "@forit/domain";

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export async function buildCartResponse(
  cart: Cart,
  productRepository: ProductRepository,
): Promise<CartResponseDTO> {
  const products = await productRepository.getByIds(
    cart.items.map((item) => item.productId),
  );

  const productsMap = new Map(products.map((product) => [product.id, product]));

  const items = cart.items.map((item) => {
    const product = productsMap.get(item.productId);

    if (!product) {
      throw new ProductNotFoundError(item.productId);
    }

    const price = product.price.toNumber();

    return {
      productId: item.productId,
      quantity: item.quantity,
      name: product.name,
      price,
      imageUrl: product.imageUrl,
      stock: product.stock,
      subtotal: roundMoney(price * item.quantity),
    };
  });

  const total = roundMoney(items.reduce((sum, item) => sum + item.subtotal, 0));

  return {
    id: cart.id,
    userId: cart.userId,
    totalItems: cart.totalItems,
    total,
    items,
    createdAt: cart.createdAt,
    updatedAt: cart.updatedAt,
  };
}
