import {
  UnauthorizedError,
  UserRole,
  validateImageUpload,
  type AuthenticatedUser,
  type ImageStorage,
  type ImageUploadFile,
  type ImageUploadRepository,
} from "@forit/domain";
import type { UploadImageResponseDTO } from "@app/DTOs/index.js";

interface UploadImageDeps {
  imageStorage: ImageStorage;
  imageUploadRepository: ImageUploadRepository;
}

interface UploadImagePayload {
  actor: AuthenticatedUser;
  file: ImageUploadFile;
}

export async function uploadImage(
  { imageStorage, imageUploadRepository }: UploadImageDeps,
  { actor, file }: UploadImagePayload,
): Promise<UploadImageResponseDTO> {
  if (actor.role !== UserRole.ADMIN) {
    throw new UnauthorizedError();
  }

  const mimeType = validateImageUpload(file);
  const uploaded = await imageStorage.uploadImage({
    data: file.data,
    mimeType,
  });

  try {
    await imageUploadRepository.save({
      publicId: uploaded.publicId,
      url: uploaded.url,
    });
  } catch (error) {
    try {
      await imageStorage.deleteImage(uploaded.publicId);
    } catch (cleanupError) {
      console.error(
        `Failed to clean up untracked image ${uploaded.publicId}:`,
        cleanupError,
      );
    }
    throw error;
  }

  return { url: uploaded.url, publicId: uploaded.publicId };
}
