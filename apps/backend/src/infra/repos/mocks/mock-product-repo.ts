import { Product, ProductRepository, type PaginatedResult, type PaginationOptions } from "@forit/domain";

export class MockedProductRepository implements ProductRepository {
  products: Product[] = [];

  constructor(products: Product[]) {
    this.products = products;
  }

  async getById(id: string): Promise<Product | null> {
    return this.products.find((product) => product.id === id) ?? null;
  }

  async getAll(
    _filters: any,
    { skip, take }: PaginationOptions,
  ): Promise<PaginatedResult<Product>> {
    return {
      items: this.products.slice(skip, skip + take),
      total: this.products.length,
    };
  }

  async save(product: Product): Promise<void> {
    const index = this.products.findIndex((p) => p.id === product.id);

    if (index === -1) {
      this.products.push(product);
    } else {
      this.products[index] = product;
    }
  }

  async delete(id: string): Promise<void> {
    this.products = this.products.filter((p) => p.id !== id);
  }

  async getByIds(ids: string[]): Promise<Product[]> {
    return this.products.filter((p) => ids.includes(p.id)); //lo agregue al tun tun, despues verificar
  }

  async getBestSellers(limit: number): Promise<Product[]> {
    return this.products.slice(0, limit);
  }
}
