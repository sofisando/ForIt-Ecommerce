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
  type ImageStorage,
  type ImageUploadRepository,
  type VariantRepository,
} from "@forit/domain";
import { Money } from "@forit/domain/dist/ValueObjects/Money.js";
import { ProductRepository } from "@forit/domain";
import { assertUniqueVariantNames } from "./variant-inputs.js";
import {
  assertPendingUpload,
  assertUniquePendingPublicIds,
  consumePendingUploads,
  deleteImageAssets,
  normalizeImageUrl,
} from "./product-image.js";

interface UpdateProductDeps {
  productRepository: ProductRepository;
  variantRepository: VariantRepository;
  imageStorage: ImageStorage;
  imageUploadRepository: ImageUploadRepository;
}
interface UpdateProductPayload {
  actor: AuthenticatedUser;
  id: string;
  dto: UpdateProductDTO;
}

interface ResolvedVariantImage {
  imageUrl: string | null;
  imagePublicId: string | null;
}

export async function updateProduct(
  {
    productRepository,
    variantRepository,
    imageStorage,
    imageUploadRepository,
  }: UpdateProductDeps,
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

  const oldProductImageUrl = product.imageUrl;
  const oldProductImagePublicId = product.imagePublicId;
  let nextProductImageUrl = oldProductImageUrl;
  let nextProductImagePublicId = oldProductImagePublicId;
  let productImageChanged = false;

  if (dto.imageUrl !== undefined) {
    nextProductImageUrl = dto.imageUrl.trim();
    productImageChanged = nextProductImageUrl !== oldProductImageUrl;

    if (productImageChanged) {
      nextProductImagePublicId = await assertPendingUpload(
        imageUploadRepository,
        dto.imagePublicId,
        nextProductImageUrl,
      );
    }
  }

  const resolvedVariantImages: ResolvedVariantImage[] = [];
  const newPublicIds: (string | null)[] = [];

  if (dto.variants !== undefined) {
    for (const input of dto.variants) {
      const existing = input.id ? existingById.get(input.id) : undefined;

      if (!existing && input.price !== undefined && input.price !== null && input.price <= 0) {
        throw new InvalidVariantError("Variant price must be greater than zero");
      }

      if (!existing) {
        const imageUrl = normalizeImageUrl(input.imageUrl);
        const imagePublicId = await assertPendingUpload(
          imageUploadRepository,
          input.imagePublicId,
          imageUrl,
        );
        newPublicIds.push(imagePublicId);
        resolvedVariantImages.push({ imageUrl, imagePublicId });
        continue;
      }

      if (input.imageUrl === undefined) {
        resolvedVariantImages.push({
          imageUrl: existing.imageUrl,
          imagePublicId: existing.imagePublicId,
        });
        continue;
      }

      const imageUrl = normalizeImageUrl(input.imageUrl);

      if (imageUrl === existing.imageUrl) {
        resolvedVariantImages.push({
          imageUrl: existing.imageUrl,
          imagePublicId: existing.imagePublicId,
        });
        continue;
      }

      const imagePublicId = await assertPendingUpload(
        imageUploadRepository,
        input.imagePublicId,
        imageUrl,
      );
      newPublicIds.push(imagePublicId);
      resolvedVariantImages.push({ imageUrl, imagePublicId });
    }
  }

  if (productImageChanged) {
    newPublicIds.push(nextProductImagePublicId);
  }

  assertUniquePendingPublicIds(newPublicIds);

  if (dto.name !== undefined) {
    product.changeName(dto.name);
  }

  if (dto.description !== undefined) {
    product.changeDescription(dto.description);
  }

  if (dto.imageUrl !== undefined) {
    product.changeImageUrl(nextProductImageUrl);
    product.changeImagePublicId(nextProductImagePublicId);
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

  const removedPublicIds: (string | null)[] = [];

  if (productImageChanged) {
    removedPublicIds.push(oldProductImagePublicId);
  }

  if (dto.variants !== undefined) {
    const keptIds = new Set<string>();

    for (const [index, input] of dto.variants.entries()) {
      const variant = input.id ? existingById.get(input.id) : undefined;
      const resolvedImage = resolvedVariantImages[index]!;

      if (variant) {
        const oldImagePublicId = variant.imagePublicId;

        variant.changeName(input.name);
        variant.changePrice(
          input.price === null || input.price === undefined
            ? null
            : new Money(input.price),
        );
        variant.changeStock(input.stock);
        variant.changeImage(resolvedImage.imageUrl, resolvedImage.imagePublicId);
        await variantRepository.save(variant);
        keptIds.add(variant.id);

        if (oldImagePublicId !== resolvedImage.imagePublicId) {
          removedPublicIds.push(oldImagePublicId);
        }

        continue;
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
        imageUrl: resolvedImage.imageUrl,
        imagePublicId: resolvedImage.imagePublicId,
      });

      await variantRepository.save(created);
    }

    for (const variant of existingVariants) {
      if (!keptIds.has(variant.id)) {
        removedPublicIds.push(variant.imagePublicId);
        await variantRepository.delete(variant.id);
      }
    }
  }

  await consumePendingUploads(imageUploadRepository, newPublicIds);
  await deleteImageAssets(imageStorage, removedPublicIds);

  return product;
}
