import {
  CartEmptyError,
  InsufficientStockError,
  Order,
  OrderState,
  ProductNotFoundError,
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  type CartRepository,
  type OrderRepository,
  type ProductInOrder,
  type ProductRepository,
} from "@forit/domain";

interface CheckoutDeps {
  cartRepository: CartRepository;
  productRepository: ProductRepository;
  orderRepository: OrderRepository;
}

interface CheckoutPayload {
  actor: AuthenticatedUser;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export async function checkout(
  { cartRepository, productRepository, orderRepository }: CheckoutDeps,
  { actor }: CheckoutPayload,
): Promise<Order> {
  if (actor.role !== UserRole.CLIENT) {
    throw new UnauthorizedError();
  }

  const cart = await cartRepository.getCartByUserId(actor.userId);

  if (!cart || cart.items.length === 0) {
    throw new CartEmptyError();
  }

  const products = await productRepository.getByIds(
    cart.items.map((item) => item.productId),
  );
  const productsMap = new Map(products.map((product) => [product.id, product]));

  const orderProducts: ProductInOrder[] = [];
  let total = 0;

  for (const item of cart.items) {
    const product = productsMap.get(item.productId);

    if (!product) {
      throw new ProductNotFoundError(item.productId);
    }

    if (item.quantity > product.stock) {
      throw new InsufficientStockError(item.productId);
    }

    const price = product.price.toNumber();
    const subtotal = roundMoney(price * item.quantity);
    total += subtotal;

    orderProducts.push({
      productId: product.id,
      name: product.name,
      imageUrl: product.imageUrl,
      price,
      quantity: item.quantity,
      subtotal,
    });
  }

  const order = new Order({
    id: crypto.randomUUID(),
    userId: actor.userId,
    products: orderProducts,
    branchId: null,
    total: roundMoney(total),
    state: OrderState.PENDING,
    date: new Date(),
  });

  return orderRepository.createFromCart({ order, cartId: cart.id });
}
