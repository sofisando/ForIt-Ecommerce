import {
  ImageDeleteError,
  ImageStorageNotConfiguredError,
  ImageUploadError,
  type ImageStorage,
  type ImageUploadInput,
  type UploadedImage,
} from "@forit/domain";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

const PRODUCT_IMAGE_FOLDER = "forit/products";
const PRODUCT_IMAGE_SIZE = 1200;

export class UnconfiguredImageStorage implements ImageStorage {
  async uploadImage(_input: ImageUploadInput): Promise<UploadedImage> {
    throw new ImageStorageNotConfiguredError(
      "Cloudinary environment variables are not configured",
    );
  }

  async deleteImage(_publicId: string): Promise<void> {
    throw new ImageStorageNotConfiguredError(
      "Cloudinary environment variables are not configured",
    );
  }
}

export class CloudinaryImageStorage implements ImageStorage {
  constructor(config: CloudinaryConfig) {
    cloudinary.config({
      cloud_name: config.cloudName,
      api_key: config.apiKey,
      api_secret: config.apiSecret,
      secure: true,
    });
  }

  async uploadImage(input: ImageUploadInput): Promise<UploadedImage> {
    try {
      const result = await new Promise<UploadApiResponse>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: PRODUCT_IMAGE_FOLDER,
            resource_type: "image",
            transformation: [
              {
                width: PRODUCT_IMAGE_SIZE,
                height: PRODUCT_IMAGE_SIZE,
                crop: "limit",
              },
            ],
          },
          (error, response) => {
            if (error || !response) {
              reject(error ?? new Error("Empty Cloudinary response"));
              return;
            }

            resolve(response);
          },
        );

        stream.end(Buffer.from(input.data));
      });

      const url = cloudinary.url(result.public_id, {
        secure: true,
        resource_type: "image",
        transformation: [
          {
            width: PRODUCT_IMAGE_SIZE,
            height: PRODUCT_IMAGE_SIZE,
            crop: "limit",
            quality: "auto",
            fetch_format: "auto",
          },
        ],
      });

      return { url, publicId: result.public_id };
    } catch (error) {
      if (error instanceof ImageStorageNotConfiguredError) {
        throw error;
      }

      throw new ImageUploadError(
        error instanceof Error ? error.message : "Cloudinary upload failed",
      );
    }
  }

  async deleteImage(publicId: string): Promise<void> {
    try {
      await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
        invalidate: true,
      });
    } catch (error) {
      throw new ImageDeleteError(
        error instanceof Error ? error.message : "Cloudinary deletion failed",
      );
    }
  }
}

export function createCloudinaryImageStorage(
  env: Record<string, string | undefined> = process.env,
): ImageStorage {
  const cloudName = env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    return new UnconfiguredImageStorage();
  }

  return new CloudinaryImageStorage({ cloudName, apiKey, apiSecret });
}
