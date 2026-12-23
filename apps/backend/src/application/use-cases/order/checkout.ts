import {
  CartEmptyError,
  InsufficientStockError,
  InvalidCouponError,
  Order,
  OrderState,
  ProductNotFoundError,
  UnauthorizedError,
  UserRole,
  priceCartWithDiscounts,
  type AuthenticatedUser,
  type CartRepository,
  type DiscountRepository,
  type OrderRepository,
  type ProductInOrder,
  type ProductRepository,
} from "@forit/domain";

interface CheckoutDeps {
  cartRepository: CartRepository;
  productRepository: ProductRepository;
  orderRepository: OrderRepository;
  discountRepository: DiscountRepository;
}

interface CheckoutPayload {
  actor: AuthenticatedUser;
}

export async function checkout(
  {
    cartRepository,
    productRepository,
    orderRepository,
    discountRepository,
  }: CheckoutDeps,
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

  const discountItems = cart.items.map((item) => {
    const product = productsMap.get(item.productId);

    if (!product) {
      throw new ProductNotFoundError(item.productId);
    }

    if (item.quantity > product.stock) {
      throw new InsufficientStockError(item.productId);
    }

    return {
      productId: product.id,
      categoryId: product.categoryId,
      quantity: item.quantity,
      unitPrice: product.price.toNumber(),
    };
  });

  const now = new Date();
  const discounts = await discountRepository.getActiveAt(now);
  const coupon = cart.couponCode
    ? await discountRepository.findByCode(cart.couponCode)
    : null;

  if (
    cart.couponCode &&
    (!coupon || coupon.code === null || !coupon.isValidAt(now))
  ) {
    throw new InvalidCouponError();
  }

  const pricing = priceCartWithDiscounts({
    items: discountItems,
    discounts,
    coupon,
    now,
  });

  if (cart.couponCode && !pricing.coupon) {
    throw new InvalidCouponError();
  }

  const orderProducts: ProductInOrder[] = pricing.items.map((item) => {
    const product = productsMap.get(item.productId);

    if (!product) {
      throw new ProductNotFoundError(item.productId);
    }

    return {
      productId: product.id,
      name: product.name,
      imageUrl: product.imageUrl,
      price: item.finalUnitPrice,
      originalPrice: item.originalUnitPrice,
      quantity: item.quantity,
      subtotal: item.subtotal,
      ...(item.discountApplied
        ? { discountApplied: item.discountApplied }
        : {}),
    };
  });

  const order = new Order({
    id: crypto.randomUUID(),
    userId: actor.userId,
    products: orderProducts,
    branchId: null,
    subtotal: pricing.subtotal,
    offerDiscount: pricing.offerDiscount,
    couponDiscount: pricing.couponDiscount,
    couponCode: pricing.coupon?.code ?? null,
    coupon: pricing.coupon
      ? {
          code: pricing.coupon.code,
          name: pricing.coupon.name,
          type: pricing.coupon.type,
          value: pricing.coupon.value,
          amount: pricing.coupon.discountAmount,
        }
      : null,
    total: pricing.total,
    state: OrderState.PENDING,
    date: now,
  });

  return orderRepository.createFromCart({ order, cartId: cart.id });
}
