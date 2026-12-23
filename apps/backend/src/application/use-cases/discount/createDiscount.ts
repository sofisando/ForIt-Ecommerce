import {
  Discount,
  DiscountAlreadyExistsError,
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  type CategoryRepository,
  type DiscountRepository,
  type ProductRepository,
} from "@forit/domain";
import type { CreateDiscountDTO } from "@app/DTOs/index.js";
import { validateDiscountScope } from "./validate-scope.js";

interface CreateDiscountDeps {
  discountRepository: DiscountRepository;
  productRepository: ProductRepository;
  categoryRepository: CategoryRepository;
}

interface CreateDiscountPayload {
  actor: AuthenticatedUser;
  dto: CreateDiscountDTO;
}

export async function createDiscount(
  {
    discountRepository,
    productRepository,
    categoryRepository,
  }: CreateDiscountDeps,
  { actor, dto }: CreateDiscountPayload,
): Promise<Discount> {
  if (actor.role !== UserRole.ADMIN) {
    throw new UnauthorizedError();
  }

  const normalizedCode = dto.code ? dto.code.trim().toUpperCase() : null;

  if (normalizedCode) {
    const existing = await discountRepository.findByCode(normalizedCode);

    if (existing) {
      throw new DiscountAlreadyExistsError();
    }
  }

  const scope = await validateDiscountScope(
    {
      productsApplied: dto.productsApplied ?? [],
      categoriesApplied: dto.categoriesApplied ?? [],
    },
    { productRepository, categoryRepository },
  );

  const discount = new Discount({
    id: crypto.randomUUID(),
    name: dto.name,
    type: dto.type,
    value: dto.value,
    code: normalizedCode,
    active: dto.active ?? true,
    dateFrom: dto.dateFrom,
    dateTo: dto.dateTo,
    productsApplied: scope.productsApplied,
    categoriesApplied: scope.categoriesApplied,
  });

  await discountRepository.save(discount);

  return discount;
}
