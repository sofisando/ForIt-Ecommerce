import type { DiscountType } from "@forit/domain";
import type { PaginationQueryDTO } from "./pagination.dto.js";

export interface DiscountResponseDTO {
  id: string;
  name: string;
  type: DiscountType;
  value: number;
  code: string | null;
  active: boolean;
  dateFrom: Date;
  dateTo: Date;
  productsApplied: string[];
  categoriesApplied: string[];
}

export interface CreateDiscountDTO {
  name: string;
  type: DiscountType;
  value: number;
  code?: string | null | undefined;
  active?: boolean | undefined;
  dateFrom: Date;
  dateTo: Date;
  productsApplied?: string[] | undefined;
  categoriesApplied?: string[] | undefined;
}

export interface UpdateDiscountDTO {
  name?: string | undefined;
  type?: DiscountType | undefined;
  value?: number | undefined;
  code?: string | null | undefined;
  active?: boolean | undefined;
  dateFrom?: Date | undefined;
  dateTo?: Date | undefined;
  productsApplied?: string[] | undefined;
  categoriesApplied?: string[] | undefined;
}

export interface GetDiscountsDTO extends PaginationQueryDTO {
  search?: string | undefined;
  kind?: "offer" | "coupon" | undefined;
}

export interface ApplyCouponDTO {
  code: string;
}
