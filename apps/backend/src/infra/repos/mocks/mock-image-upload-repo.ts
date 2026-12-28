import type {
  ImageUploadRepository,
  PendingImageUpload,
} from "@forit/domain";

export class MockedImageUploadRepository implements ImageUploadRepository {
  uploads: PendingImageUpload[] = [];
  referencedPublicIds = new Set<string>();

  constructor(uploads: PendingImageUpload[] = []) {
    this.uploads = uploads;
  }

  async save(input: {
    publicId: string;
    url: string;
    createdAt?: Date;
  }): Promise<PendingImageUpload> {
    const upload: PendingImageUpload = {
      publicId: input.publicId,
      url: input.url,
      createdAt: input.createdAt ?? new Date(),
    };
    const index = this.uploads.findIndex(
      (item) => item.publicId === input.publicId,
    );

    if (index === -1) {
      this.uploads.push(upload);
    } else {
      this.uploads[index] = upload;
    }

    return upload;
  }

  async findByPublicId(publicId: string): Promise<PendingImageUpload | null> {
    return (
      this.uploads.find((upload) => upload.publicId === publicId) ?? null
    );
  }

  async deleteByPublicId(publicId: string): Promise<void> {
    this.uploads = this.uploads.filter(
      (upload) => upload.publicId !== publicId,
    );
  }

  async findCreatedBefore(cutoff: Date): Promise<PendingImageUpload[]> {
    return this.uploads
      .filter((upload) => upload.createdAt < cutoff)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async isPublicIdReferenced(publicId: string): Promise<boolean> {
    return this.referencedPublicIds.has(publicId);
  }
}
