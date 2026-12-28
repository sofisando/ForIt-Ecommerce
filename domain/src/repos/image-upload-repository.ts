export interface PendingImageUpload {
  publicId: string;
  url: string;
  createdAt: Date;
}

export interface ImageUploadRepository {
  save(input: {
    publicId: string;
    url: string;
    createdAt?: Date;
  }): Promise<PendingImageUpload>;
  findByPublicId(publicId: string): Promise<PendingImageUpload | null>;
  deleteByPublicId(publicId: string): Promise<void>;
  findCreatedBefore(cutoff: Date): Promise<PendingImageUpload[]>;
  isPublicIdReferenced(publicId: string): Promise<boolean>;
}
