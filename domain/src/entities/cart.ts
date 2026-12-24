import { Entity } from "../utils/types/entity";
import { CartItem } from "./cartItem";

export class Cart extends Entity {
  private _couponCode: string | null;

  constructor(
    id: string,
    private _userId: string,
    private _items: CartItem[],
    private _createdAt: Date,
    private _updatedAt: Date,
    couponCode: string | null = null,
  ) {
    super(id);
    this._couponCode = couponCode ? couponCode.trim().toUpperCase() : null;
  }

  get userId(): string {
    return this._userId;
  }

  get items(): CartItem[] {
    return [...this._items];
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  get couponCode(): string | null {
    return this._couponCode;
  }

  applyCoupon(code: string): void {
    const normalized = code.trim().toUpperCase();

    if (!normalized) {
      throw new Error("Coupon code is required");
    }

    this._couponCode = normalized;
  }

  removeCoupon(): void {
    this._couponCode = null;
  }

  addItem(item: CartItem): void {
    const existingItem = this._items.find((i) =>
      i.matches(item.productId, item.variantId),
    );

    if (existingItem) {
      existingItem.increaseQuantity(item.quantity);
      return;
    }

    this._items.push(item);
  }

  private findItem(productId: string, variantId: string | null): CartItem | undefined {
    return this._items.find((item) => item.matches(productId, variantId));
  }

  decreaseItemQuantity(
    productId: string,
    amount: number,
    variantId: string | null = null,
  ): void {
    const item = this.findItem(productId, variantId);

    if (!item) {
      throw new Error("Item not found");
    }

    item.decreaseQuantity(amount);
  }

  removeItem(productId: string, variantId: string | null = null): void {
    this._items = this._items.filter(
      (item) => !item.matches(productId, variantId),
    );
  }

  changeItemQuantity(
    productId: string,
    quantity: number,
    variantId: string | null = null,
  ): void {
    const item = this.findItem(productId, variantId);

    if (!item) {
      throw new Error("Item not found in cart");
    }

    item.changeQuantity(quantity);
  }

  clear(): void {
    this._items = [];
  }

  hasProduct(productId: string, variantId: string | null = null): boolean {
    return Boolean(this.findItem(productId, variantId));
  }

  get totalItems(): number {
    return this._items.reduce((total, item) => total + item.quantity, 0);
  }
}
