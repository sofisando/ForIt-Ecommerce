import {
  UnauthorizedError,
  UserRole,
  validateImageUpload,
  type AuthenticatedUser,
  type ImageStorage,
  type ImageUploadFile,
} from "@forit/domain";
import type { UploadImageResponseDTO } from "@app/DTOs/index.js";

interface UploadImageDeps {
  imageStorage: ImageStorage;
}

interface UploadImagePayload {
  actor: AuthenticatedUser;
  file: ImageUploadFile;
}

export async function uploadImage(
  { imageStorage }: UploadImageDeps,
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

  return { url: uploaded.url };
}
