import {
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  Product,
  type ProductRepository,
  Money,
  Variant,
  type VariantRepository,
} from "@forit/domain";
import { CreateProductDTO } from "@app/DTOs/index.js";
import { assertUniqueVariantNames } from "./variant-inputs.js";

interface CreateProductDeps {
  productRepository: ProductRepository;
  variantRepository: VariantRepository;
}

interface CreateProductsPayload {
  actor: AuthenticatedUser;
  dto: CreateProductDTO;
}

export async function createProduct(
  { productRepository, variantRepository }: CreateProductDeps,
  { actor, dto }: CreateProductsPayload
): Promise<Product> {

  if (actor.role !== UserRole.ADMIN) {
    throw new UnauthorizedError();
  }

  const variantInputs = dto.variants ?? [];
  assertUniqueVariantNames(variantInputs);

  const product = new Product(
    crypto.randomUUID(),
    dto.name,
    dto.description,
    dto.imageUrl,
    new Money(dto.price),
    dto.categoryId,
    dto.stock ?? 0,
  );

  await productRepository.save(product);

  for (const input of variantInputs) {
    const variant = new Variant({
      id: crypto.randomUUID(),
      productId: product.id,
      name: input.name,
      price: input.price === null || input.price === undefined
        ? null
        : new Money(input.price),
      stock: input.stock,
    });

    await variantRepository.save(variant);
  }

  return product;
}
