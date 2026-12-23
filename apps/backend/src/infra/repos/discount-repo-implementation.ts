import {
  type Discount,
  type DiscountRepository,
  type PaginatedResult,
  type PaginationOptions,
} from "@forit/domain";
import { Prisma, type PrismaClient } from "@infra/generated/prisma/client.js";
import { DiscountMapper } from "@infra/mappers/discount.mapper.js";

const discountInclude = {
  products: { select: { id: true } },
  categories: { select: { id: true } },
} as const;

export class DiscountRepositoryPrisma implements DiscountRepository {
  private db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  async getById(id: string): Promise<Discount | null> {
    const result = await this.db.discount.findUnique({
      where: { id },
      include: discountInclude,
    });

    if (!result) return null;

    return DiscountMapper.toDomain(result);
  }

  async findByCode(code: string): Promise<Discount | null> {
    const result = await this.db.discount.findUnique({
      where: { code: code.trim().toUpperCase() },
      include: discountInclude,
    });

    if (!result) return null;

    return DiscountMapper.toDomain(result);
  }

  async getActiveAt(date: Date): Promise<Discount[]> {
    const results = await this.db.discount.findMany({
      where: {
        active: true,
        dateFrom: { lte: date },
        dateTo: { gte: date },
      },
      orderBy: [{ dateTo: "asc" }, { id: "asc" }],
      include: discountInclude,
    });

    return results.map(DiscountMapper.toDomain);
  }

  async getAll(
    filters: Prisma.DiscountWhereInput,
    { skip, take }: PaginationOptions,
  ): Promise<PaginatedResult<Discount>> {
    const [results, total] = await Promise.all([
      this.db.discount.findMany({
        where: filters,
        orderBy: [{ dateFrom: "desc" }, { id: "asc" }],
        skip,
        take,
        include: discountInclude,
      }),
      this.db.discount.count({ where: filters }),
    ]);

    return {
      items: results.map(DiscountMapper.toDomain),
      total,
    };
  }

  async save(discount: Discount): Promise<void> {
    const data = DiscountMapper.toPrisma(discount);
    const productConnections = discount.productsApplied.map((id) => ({ id }));
    const categoryConnections = discount.categoriesApplied.map((id) => ({ id }));

    await this.db.discount.upsert({
      where: { id: discount.id },
      create: {
        ...data,
        products: { connect: productConnections },
        categories: { connect: categoryConnections },
      },
      update: {
        ...data,
        products: { set: productConnections },
        categories: { set: categoryConnections },
      },
    });
  }

  async delete(id: string): Promise<void> {
    await this.db.discount.delete({
      where: { id },
    });
  }
}
