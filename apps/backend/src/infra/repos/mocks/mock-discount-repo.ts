import {
  type Discount,
  type DiscountRepository,
  type PaginatedResult,
  type PaginationOptions,
} from "@forit/domain";

function matchesFilters(discount: Discount, filters: any): boolean {
  if (!filters) return true;

  if (typeof filters.active === "boolean" && discount.active !== filters.active) {
    return false;
  }

  if (filters.code === null && discount.code !== null) return false;
  if (filters.code?.not === null && discount.code === null) return false;

  if (filters.name?.contains) {
    const search = String(filters.name.contains).toLowerCase();
    if (!discount.name.toLowerCase().includes(search)) return false;
  }

  if (filters.dateFrom?.lte instanceof Date) {
    if (discount.dateFrom.getTime() > filters.dateFrom.lte.getTime()) {
      return false;
    }
  }

  if (filters.dateTo?.gte instanceof Date) {
    if (discount.dateTo.getTime() < filters.dateTo.gte.getTime()) {
      return false;
    }
  }

  return true;
}

export class MockedDiscountRepository implements DiscountRepository {
  discounts: Discount[] = [];

  constructor(discounts: Discount[] = []) {
    this.discounts = discounts;
  }

  async getById(id: string): Promise<Discount | null> {
    return this.discounts.find((discount) => discount.id === id) ?? null;
  }

  async findByCode(code: string): Promise<Discount | null> {
    const normalized = code.trim().toUpperCase();

    return (
      this.discounts.find((discount) => discount.code === normalized) ?? null
    );
  }

  async getActiveAt(date: Date): Promise<Discount[]> {
    return this.discounts.filter((discount) => discount.isValidAt(date));
  }

  async getAll(
    filters: any,
    { skip, take }: PaginationOptions,
  ): Promise<PaginatedResult<Discount>> {
    const filtered = this.discounts.filter((discount) =>
      matchesFilters(discount, filters),
    );

    return {
      items: filtered.slice(skip, skip + take),
      total: filtered.length,
    };
  }

  async save(discount: Discount): Promise<void> {
    const index = this.discounts.findIndex((item) => item.id === discount.id);

    if (index === -1) {
      this.discounts.push(discount);
    } else {
      this.discounts[index] = discount;
    }
  }

  async delete(id: string): Promise<void> {
    this.discounts = this.discounts.filter((discount) => discount.id !== id);
  }
}
