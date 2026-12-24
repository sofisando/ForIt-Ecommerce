import {
  type PaginatedResult,
  type PaginationOptions,
  type Variant,
  type VariantRepository,
} from "@forit/domain";
import { type Prisma, type PrismaClient } from "@infra/generated/prisma/client.js";
import { VariantMapper } from "@infra/mappers/variant.mapper.js";

export class VariantRepositoryPrisma implements VariantRepository {
  private db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  async getById(id: string): Promise<Variant | null> {
    const result = await this.db.variant.findUnique({
      where: { id },
    });

    if (!result) return null;

    return VariantMapper.toDomain(result);
  }

  async getByIds(ids: string[]): Promise<Variant[]> {
    if (ids.length === 0) return [];

    const results = await this.db.variant.findMany({
      where: { id: { in: ids } },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });

    return results.map(VariantMapper.toDomain);
  }

  async getByProductId(productId: string): Promise<Variant[]> {
    const results = await this.db.variant.findMany({
      where: { productId },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });

    return results.map(VariantMapper.toDomain);
  }

  async getByProductIds(productIds: string[]): Promise<Variant[]> {
    if (productIds.length === 0) return [];

    const results = await this.db.variant.findMany({
      where: { productId: { in: productIds } },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });

    return results.map(VariantMapper.toDomain);
  }

  async getAll(
    filters: Prisma.VariantWhereInput,
    { skip, take }: PaginationOptions,
  ): Promise<PaginatedResult<Variant>> {
    const [results, total] = await Promise.all([
      this.db.variant.findMany({
        where: filters,
        orderBy: [{ name: "asc" }, { id: "asc" }],
        skip,
        take,
      }),
      this.db.variant.count({ where: filters }),
    ]);

    return {
      items: results.map(VariantMapper.toDomain),
      total,
    };
  }

  async save(variant: Variant): Promise<void> {
    const data = VariantMapper.toPrisma(variant);

    await this.db.variant.upsert({
      where: { id: variant.id },
      create: data,
      update: data,
    });
  }

  async delete(id: string): Promise<void> {
    await this.db.variant.delete({
      where: { id },
    });
  }
}
