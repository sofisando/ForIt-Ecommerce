import { Entity } from "../utils/types/entity.js";
import { InvalidDiscountError } from "../errors/types-errors.js";

export const DiscountType = {
  PERCENTAGE: "PERCENTAGE",
  FIXED_AMOUNT: "FIXED_AMOUNT",
} as const;

export type DiscountType =
  typeof DiscountType[keyof typeof DiscountType];

const CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{2,29}$/;

function normalizeCode(code: string | null | undefined): string | null {
  if (code === null || code === undefined) return null;

  const normalized = code.trim().toUpperCase();

  return normalized === "" ? null : normalized;
}

function hasMaxTwoDecimals(value: number): boolean {
  return Math.abs(value * 100 - Math.round(value * 100)) < 1e-8;
}

export interface DiscountParams {
  id: string;
  name: string;
  type: DiscountType;
  value: number;
  code?: string | null;
  productsApplied: string[];
  categoriesApplied: string[];
  active: boolean;
  dateFrom: Date;
  dateTo: Date;
}

export class Discount extends Entity {
  public readonly name: string;
  public readonly type: DiscountType;
  public readonly value: number;
  public readonly code: string | null;
  public readonly productsApplied: string[];
  public readonly categoriesApplied: string[];
  public active: boolean;
  public readonly dateFrom: Date;
  public readonly dateTo: Date;

  constructor(params: DiscountParams) {
    super(params.id);

    const name = params.name.trim();

    if (!name) {
      throw new InvalidDiscountError("Discount name is required");
    }

    if (!Number.isFinite(params.value) || params.value <= 0) {
      throw new InvalidDiscountError("Discount value must be greater than zero");
    }

    if (!hasMaxTwoDecimals(params.value)) {
      throw new InvalidDiscountError("Discount value can have at most 2 decimals");
    }

    if (
      params.type === DiscountType.PERCENTAGE &&
      params.value > 100
    ) {
      throw new InvalidDiscountError("Percentage discount cannot exceed 100%");
    }

    if (
      params.type !== DiscountType.PERCENTAGE &&
      params.type !== DiscountType.FIXED_AMOUNT
    ) {
      throw new InvalidDiscountError("Invalid discount type");
    }

    const code = normalizeCode(params.code);

    if (code !== null && !CODE_PATTERN.test(code)) {
      throw new InvalidDiscountError(
        "Coupon code must be 3 to 30 characters using letters, numbers, - or _",
      );
    }

    if (
      !(params.dateFrom instanceof Date) ||
      !(params.dateTo instanceof Date) ||
      Number.isNaN(params.dateFrom.getTime()) ||
      Number.isNaN(params.dateTo.getTime())
    ) {
      throw new InvalidDiscountError("Discount dates are invalid");
    }

    if (params.dateFrom.getTime() >= params.dateTo.getTime()) {
      throw new InvalidDiscountError("dateFrom must be before dateTo");
    }

    this.name = name;
    this.type = params.type;
    this.value = params.value;
    this.code = code;
    this.productsApplied = [...(params.productsApplied ?? [])];
    this.categoriesApplied = [...(params.categoriesApplied ?? [])];
    this.active = params.active;
    this.dateFrom = params.dateFrom;
    this.dateTo = params.dateTo;
  }

  get isCoupon(): boolean {
    return this.code !== null;
  }

  get isGlobal(): boolean {
    return (
      this.productsApplied.length === 0 &&
      this.categoriesApplied.length === 0
    );
  }

  isValidAt(date: Date): boolean {
    const time = date.getTime();

    return (
      this.active &&
      this.dateFrom.getTime() <= time &&
      this.dateTo.getTime() >= time
    );
  }

  appliesToProduct(productId: string, categoryId: string): boolean {
    if (this.isGlobal) return true;

    return (
      this.productsApplied.includes(productId) ||
      this.categoriesApplied.includes(categoryId)
    );
  }
}
