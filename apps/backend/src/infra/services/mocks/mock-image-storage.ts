import {
  ImageDeleteError,
  type ImageStorage,
  type ImageUploadInput,
  type UploadedImage,
} from "@forit/domain";

export class MockImageStorage implements ImageStorage {
  uploads: ImageUploadInput[] = [];
  deletedPublicIds: string[] = [];
  nextUrl = "https://example.com/uploaded-image.jpg";
  nextPublicId = "forit/products/uploaded-image";
  failDelete = false;

  async uploadImage(input: ImageUploadInput): Promise<UploadedImage> {
    this.uploads.push(input);
    return { url: this.nextUrl, publicId: this.nextPublicId };
  }

  async deleteImage(publicId: string): Promise<void> {
    if (this.failDelete) {
      throw new ImageDeleteError("delete failed");
    }

    this.deletedPublicIds.push(publicId);
  }
}
