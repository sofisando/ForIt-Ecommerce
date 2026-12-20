import { Prisma } from "@infra/generated/prisma/client.js";
import {
  GetCategoryDTO,
  PaginatedResponseDTO,
} from "@app/DTOs/index.js";
import type { Category, CategoryRepository } from "@forit/domain";

interface GetCategoriesDeps {
  categoryRepository: CategoryRepository;
}

export async function getCategories(
  {
    categoryRepository,
  }: GetCategoriesDeps,
  dto: GetCategoryDTO,
): Promise<PaginatedResponseDTO<Category>> {
  const filters: Prisma.CategoryWhereInput = {};

  if (dto.search) {
    filters.name = {
      contains: dto.search,
      mode: "insensitive",
    };
  }

  const { items, total } = await categoryRepository.getAll(filters, {
    skip: (dto.page - 1) * dto.limit,
    take: dto.limit,
  });

  return {
    items,
    total,
    page: dto.page,
    limit: dto.limit,
  };
}
