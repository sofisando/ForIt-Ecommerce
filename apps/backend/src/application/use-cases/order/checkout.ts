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
  type Variant,
  type VariantRepository,
} from "@forit/domain";
import { resolveProductVariant } from "../cart/resolve-cart-variant.js";

interface CheckoutDeps {
  cartRepository: CartRepository;
  productRepository: ProductRepository;
  orderRepository: OrderRepository;
  discountRepository: DiscountRepository;
  variantRepository: VariantRepository;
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
    variantRepository,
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

  const productIds = [...new Set(cart.items.map((item) => item.productId))];
  const products = await productRepository.getByIds(productIds);
  const productsMap = new Map(products.map((product) => [product.id, product]));
  const variants = await variantRepository.getByProductIds(productIds);
  const variantsByProduct = new Map<string, Variant[]>();

  for (const variant of variants) {
    const list = variantsByProduct.get(variant.productId) ?? [];
    list.push(variant);
    variantsByProduct.set(variant.productId, list);
  }

  const resolvedLines = cart.items.map((item) => {
    const product = productsMap.get(item.productId);

    if (!product) {
      throw new ProductNotFoundError(item.productId);
    }

    const resolved = resolveProductVariant(
      product,
      variantsByProduct.get(product.id) ?? [],
      item.variantId,
    );

    if (item.quantity > resolved.stock) {
      throw new InsufficientStockError(item.productId);
    }

    return { item, product, resolved };
  });

  const discountItems = resolvedLines.map(({ item, product, resolved }) => ({
    productId: product.id,
    variantId: item.variantId,
    categoryId: product.categoryId,
    quantity: item.quantity,
    unitPrice: resolved.unitPrice,
  }));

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

  const orderProducts: ProductInOrder[] = pricing.items.map((item, index) => {
    const line = resolvedLines[index];
    const product = line?.product ?? productsMap.get(item.productId);

    if (!product || !line) {
      throw new ProductNotFoundError(item.productId);
    }

    return {
      productId: product.id,
      name: product.name,
      imageUrl: line.resolved.variant?.imageUrl ?? product.imageUrl,
      price: item.finalUnitPrice,
      originalPrice: item.originalUnitPrice,
      quantity: item.quantity,
      subtotal: item.subtotal,
      ...(line.resolved.variant
        ? {
            variant: {
              id: line.resolved.variant.id,
              name: line.resolved.variant.name,
            },
          }
        : {}),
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
