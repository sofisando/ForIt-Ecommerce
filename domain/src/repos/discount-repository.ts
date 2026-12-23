import type { Discount } from "../entities/discount.js";
import type { Repository } from "../utils/index.js";

export interface DiscountRepository extends Repository<Discount> {
  findByCode: (code: string) => Promise<Discount | null>;
  getActiveAt: (date: Date) => Promise<Discount[]>;
}
