import { InvalidOrderStateError } from "../errors/types-errors.js";
import { Entity } from "../utils/types/entity.js";
// ------------
// “Snapshot” del descuento en el momento del checkout
export interface DiscountInOrder {
  id: string;
  name: string;
  type: string;
  value: number;
  amount: number;
}

// “Snapshot” del cupón en el momento del checkout
export interface CouponInOrder {
  code: string;
  name: string;
  type: string;
  value: number;
  amount: number;
}
// “Snapshot” de la variante en el momento del checkout
interface VariantInCart {
  id: string;
  attribute: {
    title: string; // "Color" | "Tamaño" | "Material"
    name: string; // "Rojo" | "S" | "Cuero"
    value: string | null; // "#ff0000" | URL de imagen | null
  };
}
// “Snapshot” del producto en el momento del checkout
export interface ProductInOrder {
  productId: string;
  name: string;
  imageUrl: string;
  price: number;
  originalPrice?: number;
  variant?: VariantInCart;
  discountApplied?: DiscountInOrder;
  quantity: number;
  subtotal: number;
}
//-----------

export const OrderState = {
  PENDING: "PENDING",
  ACCEPTED: "ACCEPTED",
  READY: "READY",
  CANCELED: "CANCELED",
  DELIVERED: "DELIVERED",
} as const;

export type OrderState =
  typeof OrderState[keyof typeof OrderState];

export interface OrderCustomer {
  name: string;
  email: string;
}

const allowedTransitions: Record<OrderState, OrderState[]> = {
  PENDING: [OrderState.ACCEPTED, OrderState.CANCELED],
  ACCEPTED: [OrderState.READY, OrderState.CANCELED],
  READY: [OrderState.DELIVERED, OrderState.CANCELED],
  CANCELED: [],
  DELIVERED: [],
};

export class Order extends Entity {
  constructor(params: {
    id: string;
    userId: string;
    products: ProductInOrder[];
    branchId: string | null;
    total: number;
    subtotal?: number;
    offerDiscount?: number;
    couponDiscount?: number;
    couponCode?: string | null;
    coupon?: CouponInOrder | null;
    state: OrderState;
    date: Date;
    customer?: OrderCustomer | undefined;
  }) {
    super(params.id);

    if (params.products.length === 0) {
      throw new Error("Order must have at least one product");
    }

    this.userId = params.userId;
    this.products = params.products;
    this.branchId = params.branchId;
    this.total = params.total;
    this.subtotal = params.subtotal ?? params.total;
    this.offerDiscount = params.offerDiscount ?? 0;
    this.couponDiscount = params.couponDiscount ?? 0;
    this.coupon = params.coupon ?? null;
    this.couponCode =
      params.coupon?.code ?? params.couponCode ?? null;
    this.state = params.state;
    this.date = params.date;
    this.customer = params.customer;
  }

  public readonly userId: string;
  public readonly products: ProductInOrder[];
  public readonly branchId: string | null;
  public readonly total: number;
  public readonly subtotal: number;
  public readonly offerDiscount: number;
  public readonly couponDiscount: number;
  public readonly couponCode: string | null;
  public readonly coupon: CouponInOrder | null;
  public state: OrderState;
  public readonly date: Date;
  public readonly customer: OrderCustomer | undefined;

  get discountTotal(): number {
    return Math.round((this.offerDiscount + this.couponDiscount) * 100) / 100;
  }

  changeState(nextState: OrderState): void {
    if (!allowedTransitions[this.state].includes(nextState)) {
      throw new InvalidOrderStateError(
        `Cannot change order state from ${this.state} to ${nextState}`,
      );
    }

    this.state = nextState;
  }

  cancel(): void {
    this.changeState(OrderState.CANCELED);
  }
}
