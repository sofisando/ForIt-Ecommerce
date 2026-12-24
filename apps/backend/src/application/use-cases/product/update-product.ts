import { UpdateProductDTO } from "@app/DTOs/index.js";
import {
  AuthenticatedUser,
  InvalidVariantError,
  Product,
  ProductNotFoundError,
  UnauthorizedError,
  UserRole,
  Variant,
  VariantNotFoundError,
  type VariantRepository,
} from "@forit/domain";
import { Money } from "@forit/domain/dist/ValueObjects/Money.js";
import { ProductRepository } from "@forit/domain";
import { assertUniqueVariantNames } from "./variant-inputs.js";

interface UpdateProductDeps {
  productRepository: ProductRepository;
  variantRepository: VariantRepository;
}
interface UpdateProductPayload {
  actor: AuthenticatedUser;
  id: string;
  dto: UpdateProductDTO;
}

export async function updateProduct(
  { productRepository, variantRepository }: UpdateProductDeps,
  { actor, id, dto }: UpdateProductPayload,
): Promise<Product> {
  if (actor.role !== UserRole.ADMIN) {
    throw new UnauthorizedError();
  }

  const product = await productRepository.getById(id);
  if (!product) {
    throw new ProductNotFoundError();
  }

  const existingVariants =
    dto.variants !== undefined
      ? await variantRepository.getByProductId(id)
      : [];
  const existingById = new Map(
    existingVariants.map((variant) => [variant.id, variant]),
  );

  if (dto.variants !== undefined) {
    assertUniqueVariantNames(dto.variants);

    for (const input of dto.variants) {
      if (input.id && !existingById.has(input.id)) {
        throw new VariantNotFoundError();
      }
    }
  }

  if (dto.name !== undefined) {
    product.changeName(dto.name);
  }

  if (dto.description !== undefined) {
    product.changeDescription(dto.description);
  }

  if (dto.imageUrl !== undefined) {
    product.changeImageUrl(dto.imageUrl);
  }

  if (dto.price !== undefined) {
    product.changePrice(new Money(dto.price));
  }

  if (dto.stock !== undefined) {
    product.changeStock(dto.stock);
  }

  if (dto.categoryId !== undefined) {
    product.changeCategory(dto.categoryId);
  }

  await productRepository.save(product);

  if (dto.variants !== undefined) {
    const keptIds = new Set<string>();

    for (const input of dto.variants) {
      const variant = input.id ? existingById.get(input.id) : undefined;

      if (variant) {
        variant.changeName(input.name);
        variant.changePrice(
          input.price === null || input.price === undefined
            ? null
            : new Money(input.price),
        );
        variant.changeStock(input.stock);
        await variantRepository.save(variant);
        keptIds.add(variant.id);
        continue;
      }

      if (input.price !== undefined && input.price !== null && input.price <= 0) {
        throw new InvalidVariantError("Variant price must be greater than zero");
      }

      const created = new Variant({
        id: crypto.randomUUID(),
        productId: product.id,
        name: input.name,
        price:
          input.price === null || input.price === undefined
            ? null
            : new Money(input.price),
        stock: input.stock,
      });

      await variantRepository.save(created);
    }

    for (const variant of existingVariants) {
      if (!keptIds.has(variant.id)) {
        await variantRepository.delete(variant.id);
      }
    }
  }

  return product;
}
