import type { ImageStorage, ImageUploadRepository } from "@forit/domain";

export const ABANDONED_IMAGE_UPLOAD_TTL_MS = 24 * 60 * 60 * 1000;

interface CleanupAbandonedImagesDeps {
  imageStorage: ImageStorage;
  imageUploadRepository: ImageUploadRepository;
}

interface CleanupAbandonedImagesPayload {
  now?: Date;
  ttlMs?: number;
}

export interface CleanupAbandonedImagesResult {
  deleted: number;
  skipped: number;
  failed: number;
}

export async function cleanupAbandonedImages(
  { imageStorage, imageUploadRepository }: CleanupAbandonedImagesDeps,
  { now = new Date(), ttlMs = ABANDONED_IMAGE_UPLOAD_TTL_MS }: CleanupAbandonedImagesPayload = {},
): Promise<CleanupAbandonedImagesResult> {
  const cutoff = new Date(now.getTime() - ttlMs);
  const candidates =
    await imageUploadRepository.findCreatedBefore(cutoff);
  const result: CleanupAbandonedImagesResult = {
    deleted: 0,
    skipped: 0,
    failed: 0,
  };

  for (const candidate of candidates) {
    const referenced = await imageUploadRepository.isPublicIdReferenced(
      candidate.publicId,
    );

    if (referenced) {
      await imageUploadRepository.deleteByPublicId(candidate.publicId);
      result.skipped += 1;
      continue;
    }

    try {
      await imageStorage.deleteImage(candidate.publicId);
      await imageUploadRepository.deleteByPublicId(candidate.publicId);
      result.deleted += 1;
    } catch (error) {
      console.error(
        `Failed to clean up abandoned image ${candidate.publicId}:`,
        error,
      );
      result.failed += 1;
    }
  }

  return result;
}
