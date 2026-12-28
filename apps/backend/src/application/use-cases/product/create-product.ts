import {
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  Product,
  type ProductRepository,
  Money,
  Variant,
  type VariantRepository,
  type ImageUploadRepository,
} from "@forit/domain";
import { CreateProductDTO } from "@app/DTOs/index.js";
import { assertUniqueVariantNames } from "./variant-inputs.js";
import {
  assertPendingUpload,
  assertUniquePendingPublicIds,
  consumePendingUploads,
  normalizeImageUrl,
} from "./product-image.js";

interface CreateProductDeps {
  productRepository: ProductRepository;
  variantRepository: VariantRepository;
  imageUploadRepository: ImageUploadRepository;
}

interface CreateProductsPayload {
  actor: AuthenticatedUser;
  dto: CreateProductDTO;
}

export async function createProduct(
  { productRepository, variantRepository, imageUploadRepository }: CreateProductDeps,
  { actor, dto }: CreateProductsPayload,
): Promise<Product> {
  if (actor.role !== UserRole.ADMIN) {
    throw new UnauthorizedError();
  }

  const variantInputs = dto.variants ?? [];
  assertUniqueVariantNames(variantInputs);

  const productImageUrl = dto.imageUrl.trim();
  const productImagePublicId = await assertPendingUpload(
    imageUploadRepository,
    dto.imagePublicId,
    productImageUrl,
  );

  const resolvedVariants = [];

  for (const input of variantInputs) {
    const imageUrl = normalizeImageUrl(input.imageUrl);
    const imagePublicId = await assertPendingUpload(
      imageUploadRepository,
      input.imagePublicId,
      imageUrl,
    );

    resolvedVariants.push({ input, imageUrl, imagePublicId });
  }

  const usedPublicIds = [
    productImagePublicId,
    ...resolvedVariants.map((variant) => variant.imagePublicId),
  ];
  assertUniquePendingPublicIds(usedPublicIds);

  const product = new Product(
    crypto.randomUUID(),
    dto.name,
    dto.description,
    productImageUrl,
    new Money(dto.price),
    dto.categoryId,
    dto.stock ?? 0,
    productImagePublicId,
  );

  await productRepository.save(product);

  for (const { input, imageUrl, imagePublicId } of resolvedVariants) {
    const variant = new Variant({
      id: crypto.randomUUID(),
      productId: product.id,
      name: input.name,
      price: input.price === null || input.price === undefined
        ? null
        : new Money(input.price),
      stock: input.stock,
      imageUrl,
      imagePublicId,
    });

    await variantRepository.save(variant);
  }

  await consumePendingUploads(imageUploadRepository, usedPublicIds);

  return product;
}
