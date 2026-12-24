import type {
  ImageStorage,
  ImageUploadInput,
  UploadedImage,
} from "@forit/domain";

export class MockImageStorage implements ImageStorage {
  uploads: ImageUploadInput[] = [];
  nextUrl = "https://example.com/uploaded-image.jpg";

  async uploadImage(input: ImageUploadInput): Promise<UploadedImage> {
    this.uploads.push(input);
    return { url: this.nextUrl };
  }
}
