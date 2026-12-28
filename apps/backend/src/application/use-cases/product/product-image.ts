import {
  InvalidImageError,
  type ImageStorage,
  type ImageUploadRepository,
} from "@forit/domain";

export function normalizeImageUrl(
  value: string | null | undefined,
): string | null {
  const normalized = value?.trim() ?? "";
  return normalized === "" ? null : normalized;
}

export function normalizeImagePublicId(
  value: string | null | undefined,
): string | null {
  const normalized = value?.trim() ?? "";
  return normalized === "" ? null : normalized;
}

export async function assertPendingUpload(
  imageUploadRepository: ImageUploadRepository,
  publicId: string | null | undefined,
  imageUrl: string | null | undefined,
): Promise<string | null> {
  const normalizedPublicId = normalizeImagePublicId(publicId);
  const normalizedUrl = normalizeImageUrl(imageUrl);

  if (!normalizedUrl) {
    if (normalizedPublicId) {
      throw new InvalidImageError(
        "imageUrl is required when imagePublicId is provided",
      );
    }

    return null;
  }

  if (!normalizedPublicId) {
    throw new InvalidImageError(
      "imagePublicId is required for uploaded images",
    );
  }

  const pending = await imageUploadRepository.findByPublicId(normalizedPublicId);

  if (!pending || pending.url !== normalizedUrl) {
    throw new InvalidImageError("Image upload not found or expired");
  }

  return normalizedPublicId;
}

export function assertUniquePendingPublicIds(
  publicIds: (string | null | undefined)[],
): void {
  const seen = new Set<string>();

  for (const publicId of publicIds) {
    if (!publicId) continue;

    if (seen.has(publicId)) {
      throw new InvalidImageError("Duplicate image reference");
    }

    seen.add(publicId);
  }
}

export async function consumePendingUploads(
  imageUploadRepository: ImageUploadRepository,
  publicIds: (string | null | undefined)[],
): Promise<void> {
  for (const publicId of new Set(publicIds)) {
    if (!publicId) continue;

    try {
      await imageUploadRepository.deleteByPublicId(publicId);
    } catch (error) {
      console.error(`Failed to release pending image ${publicId}:`, error);
    }
  }
}

export async function deleteImageAssets(
  imageStorage: ImageStorage,
  publicIds: (string | null | undefined)[],
): Promise<void> {
  for (const publicId of new Set(publicIds)) {
    if (!publicId) continue;

    try {
      await imageStorage.deleteImage(publicId);
    } catch (error) {
      console.error(`Failed to delete image asset ${publicId}:`, error);
    }
  }
}
