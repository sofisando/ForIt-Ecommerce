import {
  AuthenticatedUser,
  ProductNotFoundError,
  UnauthorizedError,
  UserRole,
  type ImageStorage,
  type ProductRepository,
  type VariantRepository,
} from "@forit/domain";
import { DeleteProductDTO } from "@app/DTOs/index.js";
import { deleteImageAssets } from "./product-image.js";

interface DeleteProductDeps {
  productRepository: ProductRepository;
  variantRepository: VariantRepository;
  imageStorage: ImageStorage;
}
interface DeleteProductPayload {
  actor: AuthenticatedUser;
  dto: DeleteProductDTO;
}

export async function deleteProduct(
  { productRepository, variantRepository, imageStorage }: DeleteProductDeps,
  { actor, dto }: DeleteProductPayload,
): Promise<void> {
  if (actor.role !== UserRole.ADMIN) {
    throw new UnauthorizedError();
  }

  const product = await productRepository.getById(dto.id);
  if (!product) {
    throw new ProductNotFoundError();
  }

  const variants = await variantRepository.getByProductId(dto.id);
  const publicIds = [
    product.imagePublicId,
    ...variants.map((variant) => variant.imagePublicId),
  ];

  await productRepository.delete(dto.id);
  await deleteImageAssets(imageStorage, publicIds);
}
