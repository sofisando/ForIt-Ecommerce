import {
  UnauthorizedError,
  UserRole,
  type AuthenticatedUser,
  type ImageStorage,
  type ImageUploadRepository,
} from "@forit/domain";

interface ReleaseImageDeps {
  imageStorage: ImageStorage;
  imageUploadRepository: ImageUploadRepository;
}

interface ReleaseImagePayload {
  actor: AuthenticatedUser;
  publicId: string;
}

export async function releaseImage(
  { imageStorage, imageUploadRepository }: ReleaseImageDeps,
  { actor, publicId }: ReleaseImagePayload,
): Promise<void> {
  if (actor.role !== UserRole.ADMIN) {
    throw new UnauthorizedError();
  }

  const pending = await imageUploadRepository.findByPublicId(publicId);

  if (!pending) return;

  const referenced = await imageUploadRepository.isPublicIdReferenced(publicId);

  if (referenced) {
    await imageUploadRepository.deleteByPublicId(publicId);
    return;
  }

  await imageStorage.deleteImage(publicId);
  await imageUploadRepository.deleteByPublicId(publicId);
}
