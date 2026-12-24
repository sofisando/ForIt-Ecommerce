import type {
  PaginatedResult,
  PaginationOptions,
  Variant,
  VariantRepository,
} from "@forit/domain";

export class MockedVariantRepository implements VariantRepository {
  variants: Variant[] = [];

  constructor(variants: Variant[] = []) {
    this.variants = variants;
  }

  async getById(id: string): Promise<Variant | null> {
    return this.variants.find((variant) => variant.id === id) ?? null;
  }

  async getByIds(ids: string[]): Promise<Variant[]> {
    return this.variants.filter((variant) => ids.includes(variant.id));
  }

  async getByProductId(productId: string): Promise<Variant[]> {
    return this.variants.filter((variant) => variant.productId === productId);
  }

  async getByProductIds(productIds: string[]): Promise<Variant[]> {
    return this.variants.filter((variant) =>
      productIds.includes(variant.productId),
    );
  }

  async getAll(
    _filters: unknown,
    { skip, take }: PaginationOptions,
  ): Promise<PaginatedResult<Variant>> {
    return {
      items: this.variants.slice(skip, skip + take),
      total: this.variants.length,
    };
  }

  async save(variant: Variant): Promise<void> {
    const index = this.variants.findIndex((item) => item.id === variant.id);

    if (index === -1) {
      this.variants.push(variant);
    } else {
      this.variants[index] = variant;
    }
  }

  async delete(id: string): Promise<void> {
    this.variants = this.variants.filter((variant) => variant.id !== id);
  }
}
