import { PrismaClient } from "@infra/generated/prisma/client.js"
import { Category, CategoryRepository, type PaginatedResult, type PaginationOptions } from "@forit/domain";
import { CategoryMapper } from '@infra/mappers/index.js';

export class CategoryRepositoryPrisma implements CategoryRepository {
  private db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  async getById(id: string): Promise<Category | null> {
    const result = await this.db.category.findUnique({
      where: { id },
    });

    if (!result) return null;

    return CategoryMapper.toDomain(result);
  }

  async getAll(
    filters: any,
    { skip, take }: PaginationOptions,
  ): Promise<PaginatedResult<Category>> {
    const [results, total] = await Promise.all([
      this.db.category.findMany({
        where: filters,
        orderBy: [{ name: "asc" }, { id: "asc" }],
        skip,
        take,
      }),
      this.db.category.count({ where: filters }),
    ]);

    return {
      items: results.map(CategoryMapper.toDomain),
      total,
    };
  }

  async save(category: Category): Promise<void> {
    const data = CategoryMapper.toPrisma(category);

    await this.db.category.upsert({
      where: { id: category.id },
      create: data,
      update: data,
    });
  }

  async delete(id: string): Promise<void> {
    await this.db.category.delete({
      where: { id },
    });
  }

  async findByName(name: string): Promise<Category | undefined> {
    const result = await this.db.category.findUnique({
      where: { name },
    });

    if (!result) return undefined;

    return CategoryMapper.toDomain(result);
  }
}
