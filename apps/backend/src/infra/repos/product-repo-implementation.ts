import { PrismaClient } from "@infra/generated/prisma/client.js";
import { Product, ProductRepository, type PaginatedResult, type PaginationOptions } from "@forit/domain";
import { ProductMapper } from "@infra/mappers/index.js";

export class ProductRepositoryPrisma implements ProductRepository {
  private db: PrismaClient;

  constructor(db: PrismaClient) {
    //acá va el tipo de PrismaClient
    this.db = db;
  }

  async getById(id: string): Promise<Product | null> {
    const result = await this.db.product.findUnique({
      where: { id },
    });

    if (!result) return null;

    return ProductMapper.toDomain(result);
  }

  async getByIds(ids: string[]): Promise<Product[]> {
    const results = await this.db.product.findMany({
      where: {
        id: {
          in: ids,
        },
      },
    });

    return results.map(ProductMapper.toDomain);
  }

  async getBestSellers(limit: number): Promise<Product[]> {
    const rows = await this.db.$queryRaw<{ productId: string }[]>`
      SELECT oi.snapshot->>'productId' AS "productId"
      FROM "OrderItem" oi
      INNER JOIN "Order" o ON o.id = oi."orderId"
      WHERE o.state <> 'CANCELED'
        AND oi.snapshot->>'productId' IS NOT NULL
      GROUP BY oi.snapshot->>'productId'
      ORDER BY SUM(oi.quantity) DESC, oi.snapshot->>'productId' ASC
      LIMIT ${limit}
    `;

    if (rows.length === 0) return [];

    const products = await this.getByIds(rows.map((row) => row.productId));
    const productsById = new Map(
      products.map((product) => [product.id, product]),
    );

    return rows
      .map((row) => productsById.get(row.productId))
      .filter((product): product is Product => product !== undefined);
  }

  async getAll(
    filters: any,
    { skip, take }: PaginationOptions,
  ): Promise<PaginatedResult<Product>> {
    const [results, total] = await Promise.all([
      this.db.product.findMany({
        where: filters,
        orderBy: [{ name: "asc" }, { id: "asc" }],
        skip,
        take,
      }),
      this.db.product.count({ where: filters }),
    ]);

    return {
      items: results.map(ProductMapper.toDomain),
      total,
    };
  }

  async save(product: Product): Promise<void> {
    const data = ProductMapper.toPrisma(product);

    await this.db.product.upsert({
      where: { id: product.id },
      create: data,
      update: data,
    });
  }

  async delete(id: string): Promise<void> {
    await this.db.product.delete({
      where: { id },
    });
  }
}
