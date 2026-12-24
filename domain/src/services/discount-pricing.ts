import { Discount, DiscountType } from "../entities/discount.js";

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export interface DiscountableCartItem {
  productId: string;
  categoryId: string;
  quantity: number;
  unitPrice: number;
  variantId?: string | null;
}

export interface AppliedItemDiscount {
  id: string;
  name: string;
  type: DiscountType;
  value: number;
  amount: number;
}

export interface PricedCartItem {
  productId: string;
  variantId: string | null;
  categoryId: string;
  quantity: number;
  originalUnitPrice: number;
  finalUnitPrice: number;
  originalSubtotal: number;
  subtotal: number;
  discountAmount: number;
  discountApplied: AppliedItemDiscount | null;
}

export interface AppliedCoupon {
  id: string;
  name: string;
  code: string;
  type: DiscountType;
  value: number;
  discountAmount: number;
}

export interface CartPricingResult {
  items: PricedCartItem[];
  subtotal: number;
  offerDiscount: number;
  couponDiscount: number;
  discountTotal: number;
  total: number;
  coupon: AppliedCoupon | null;
}

export interface BestOfferResult {
  discount: Discount;
  unitDiscount: number;
  finalUnitPrice: number;
}

function calculateUnitDiscount(discount: Discount, unitPrice: number): number {
  if (discount.type === DiscountType.PERCENTAGE) {
    return Math.min(
      roundMoney((unitPrice * discount.value) / 100),
      roundMoney(unitPrice),
    );
  }

  return Math.min(roundMoney(discount.value), roundMoney(unitPrice));
}

function isAutomaticOffer(discount: Discount): boolean {
  return discount.code === null;
}

export function findBestOfferForItem(params: {
  discounts: Discount[];
  productId: string;
  categoryId: string;
  unitPrice: number;
  now: Date;
}): BestOfferResult | null {
  const { discounts, productId, categoryId, unitPrice, now } = params;
  let best: BestOfferResult | null = null;

  for (const discount of discounts) {
    if (!isAutomaticOffer(discount)) continue;
    if (!discount.isValidAt(now)) continue;
    if (!discount.appliesToProduct(productId, categoryId)) continue;

    const unitDiscount = calculateUnitDiscount(discount, unitPrice);

    if (unitDiscount <= 0) continue;

    if (
      !best ||
      unitDiscount > best.unitDiscount ||
      (unitDiscount === best.unitDiscount &&
        discount.id.localeCompare(best.discount.id) < 0)
    ) {
      best = {
        discount,
        unitDiscount,
        finalUnitPrice: roundMoney(Math.max(0, unitPrice - unitDiscount)),
      };
    }
  }

  return best;
}

export function priceCartWithDiscounts(params: {
  items: DiscountableCartItem[];
  discounts: Discount[];
  coupon?: Discount | null;
  now: Date;
}): CartPricingResult {
  const { items, discounts, now } = params;

  const pricedItems: PricedCartItem[] = items.map((item) => {
    const originalUnitPrice = roundMoney(item.unitPrice);
    const originalSubtotal = roundMoney(originalUnitPrice * item.quantity);
    const bestOffer = findBestOfferForItem({
      discounts,
      productId: item.productId,
      categoryId: item.categoryId,
      unitPrice: originalUnitPrice,
      now,
    });

    if (!bestOffer) {
      return {
        productId: item.productId,
        variantId: item.variantId ?? null,
        categoryId: item.categoryId,
        quantity: item.quantity,
        originalUnitPrice,
        finalUnitPrice: originalUnitPrice,
        originalSubtotal,
        subtotal: originalSubtotal,
        discountAmount: 0,
        discountApplied: null,
      };
    }

    const subtotal = roundMoney(bestOffer.finalUnitPrice * item.quantity);
    const discountAmount = roundMoney(originalSubtotal - subtotal);

    return {
      productId: item.productId,
      variantId: item.variantId ?? null,
      categoryId: item.categoryId,
      quantity: item.quantity,
      originalUnitPrice,
      finalUnitPrice: bestOffer.finalUnitPrice,
      originalSubtotal,
      subtotal,
      discountAmount,
      discountApplied: {
        id: bestOffer.discount.id,
        name: bestOffer.discount.name,
        type: bestOffer.discount.type,
        value: bestOffer.discount.value,
        amount: discountAmount,
      },
    };
  });

  const subtotal = roundMoney(
    pricedItems.reduce((sum, item) => sum + item.originalSubtotal, 0),
  );
  const offerDiscount = roundMoney(
    pricedItems.reduce((sum, item) => sum + item.discountAmount, 0),
  );

  let couponDiscount = 0;
  let appliedCoupon: AppliedCoupon | null = null;
  const coupon = params.coupon ?? null;

  if (coupon && coupon.code !== null && coupon.isValidAt(now)) {
    const eligibleSubtotal = roundMoney(
      pricedItems.reduce(
        (sum, item) =>
          coupon.appliesToProduct(item.productId, item.categoryId)
            ? sum + item.subtotal
            : sum,
        0,
      ),
    );

    if (eligibleSubtotal > 0) {
      const candidate =
        coupon.type === DiscountType.PERCENTAGE
          ? roundMoney((eligibleSubtotal * coupon.value) / 100)
          : roundMoney(coupon.value);
      const capped = roundMoney(Math.min(candidate, eligibleSubtotal));

      if (capped > 0) {
        couponDiscount = capped;
        appliedCoupon = {
          id: coupon.id,
          name: coupon.name,
          code: coupon.code,
          type: coupon.type,
          value: coupon.value,
          discountAmount: capped,
        };
      }
    }
  }

  const rawTotal = roundMoney(subtotal - offerDiscount - couponDiscount);
  const total = Math.max(0, rawTotal);
  const discountTotal = roundMoney(subtotal - total);

  return {
    items: pricedItems,
    subtotal,
    offerDiscount,
    couponDiscount,
    discountTotal,
    total,
    coupon: appliedCoupon,
  };
}
