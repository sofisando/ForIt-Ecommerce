import {
  Discount,
  DiscountAlreadyExistsError,
  DiscountNotFoundError,
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  type CategoryRepository,
  type DiscountRepository,
  type ProductRepository,
} from "@forit/domain";
import type { UpdateDiscountDTO } from "@app/DTOs/index.js";
import { validateDiscountScope } from "./validate-scope.js";

interface UpdateDiscountDeps {
  discountRepository: DiscountRepository;
  productRepository: ProductRepository;
  categoryRepository: CategoryRepository;
}

interface UpdateDiscountPayload {
  actor: AuthenticatedUser;
  id: string;
  dto: UpdateDiscountDTO;
}

export async function updateDiscount(
  {
    discountRepository,
    productRepository,
    categoryRepository,
  }: UpdateDiscountDeps,
  { actor, id, dto }: UpdateDiscountPayload,
): Promise<Discount> {
  if (actor.role !== UserRole.ADMIN) {
    throw new UnauthorizedError();
  }

  const existing = await discountRepository.getById(id);

  if (!existing) {
    throw new DiscountNotFoundError();
  }

  const nextCode =
    dto.code !== undefined
      ? dto.code
        ? dto.code.trim().toUpperCase()
        : null
      : existing.code;

  if (nextCode && nextCode !== existing.code) {
    const conflict = await discountRepository.findByCode(nextCode);

    if (conflict && conflict.id !== existing.id) {
      throw new DiscountAlreadyExistsError();
    }
  }

  const nextProducts = dto.productsApplied ?? existing.productsApplied;
  const nextCategories = dto.categoriesApplied ?? existing.categoriesApplied;

  const scope = await validateDiscountScope(
    {
      productsApplied: nextProducts,
      categoriesApplied: nextCategories,
    },
    { productRepository, categoryRepository },
  );

  const updated = new Discount({
    id: existing.id,
    name: dto.name ?? existing.name,
    type: dto.type ?? existing.type,
    value: dto.value ?? existing.value,
    code: nextCode,
    active: dto.active ?? existing.active,
    dateFrom: dto.dateFrom ?? existing.dateFrom,
    dateTo: dto.dateTo ?? existing.dateTo,
    productsApplied: scope.productsApplied,
    categoriesApplied: scope.categoriesApplied,
  });

  await discountRepository.save(updated);

  return updated;
}
