import { InvalidImageError } from "../errors/types-errors.js";

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export interface ImageUploadInput {
  data: Uint8Array;
  mimeType: AllowedImageMimeType;
}

export interface UploadedImage {
  url: string;
  publicId: string;
}

export interface ImageStorage {
  uploadImage(input: ImageUploadInput): Promise<UploadedImage>;
  deleteImage(publicId: string): Promise<void>;
}

export interface ImageUploadFile {
  data: Uint8Array;
  mimeType: string;
  size: number;
}

function hasBytes(data: Uint8Array, offset: number, expected: number[]): boolean {
  return expected.every((byte, index) => data[offset + index] === byte);
}

export function detectImageMimeType(
  data: Uint8Array,
): AllowedImageMimeType | null {
  if (
    data.length >= 3 &&
    data[0] === 0xff &&
    data[1] === 0xd8 &&
    data[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    data.length >= 8 &&
    hasBytes(data, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  ) {
    return "image/png";
  }

  if (
    data.length >= 12 &&
    hasBytes(data, 0, [0x52, 0x49, 0x46, 0x46]) &&
    hasBytes(data, 8, [0x57, 0x45, 0x42, 0x50])
  ) {
    return "image/webp";
  }

  return null;
}

export function validateImageUpload(file: ImageUploadFile): AllowedImageMimeType {
  if (file.size <= 0 || file.data.length === 0) {
    throw new InvalidImageError("Image is required");
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES || file.data.length > MAX_IMAGE_SIZE_BYTES) {
    throw new InvalidImageError("Image must be 5 MB or smaller");
  }

  if (
    !(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.mimeType)
  ) {
    throw new InvalidImageError("Image must be JPEG, PNG or WebP");
  }

  const detected = detectImageMimeType(file.data);

  if (!detected || detected !== file.mimeType) {
    throw new InvalidImageError("Image file content is invalid");
  }

  return detected;
}
