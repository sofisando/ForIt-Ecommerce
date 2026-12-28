import {
  ImageStorageNotConfiguredError,
  InvalidImageError,
  MAX_IMAGE_SIZE_BYTES,
  UnauthorizedError,
  UserRole,
} from "@forit/domain";
import { describe, expect, test } from "vitest";
import { MockedImageUploadRepository } from "@infra/repos/mocks/mock-image-upload-repo.js";
import { MockImageStorage } from "@infra/services/mocks/mock-image-storage.js";
import {
  createCloudinaryImageStorage,
  UnconfiguredImageStorage,
} from "@infra/services/cloudinary-image-storage.js";
import { uploadImage } from "./uploadImage.js";

const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00,
]);
const WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
]);

const adminActor = { userId: "admin-1", role: UserRole.ADMIN };
const imageUploadRepository = new MockedImageUploadRepository();

describe("uploadImage", () => {
  test("uploads a valid JPEG as ADMIN and returns the storage URL", async () => {
    const imageStorage = new MockImageStorage();
    imageStorage.nextUrl = "https://res.cloudinary.com/demo/image/upload/v1/img.jpg";

    const result = await uploadImage(
      { imageStorage, imageUploadRepository },
      {
        actor: adminActor,
        file: {
          data: JPEG_BYTES,
          mimeType: "image/jpeg",
          size: JPEG_BYTES.length,
        },
      },
    );

    expect(result).toEqual({
      url: imageStorage.nextUrl,
      publicId: imageStorage.nextPublicId,
    });
    expect(
      await imageUploadRepository.findByPublicId(imageStorage.nextPublicId),
    ).toMatchObject({
      publicId: imageStorage.nextPublicId,
      url: imageStorage.nextUrl,
    });
    expect(imageStorage.uploads).toHaveLength(1);
    expect(imageStorage.uploads[0]).toMatchObject({
      data: JPEG_BYTES,
      mimeType: "image/jpeg",
    });
  });

  test("accepts PNG and WebP files", async () => {
    const imageStorage = new MockImageStorage();

    await uploadImage(
      { imageStorage, imageUploadRepository },
      {
        actor: adminActor,
        file: {
          data: PNG_BYTES,
          mimeType: "image/png",
          size: PNG_BYTES.length,
        },
      },
    );
    await uploadImage(
      { imageStorage, imageUploadRepository },
      {
        actor: adminActor,
        file: {
          data: WEBP_BYTES,
          mimeType: "image/webp",
          size: WEBP_BYTES.length,
        },
      },
    );

    expect(imageStorage.uploads.map((upload) => upload.mimeType)).toEqual([
      "image/png",
      "image/webp",
    ]);
  });

  test("rejects non-ADMIN actors before touching storage", async () => {
    const imageStorage = new MockImageStorage();

    await expect(
      uploadImage(
        { imageStorage, imageUploadRepository },
        {
          actor: { userId: "client-1", role: UserRole.CLIENT },
          file: {
            data: JPEG_BYTES,
            mimeType: "image/jpeg",
            size: JPEG_BYTES.length,
          },
        },
      ),
    ).rejects.toThrow(UnauthorizedError);
    expect(imageStorage.uploads).toHaveLength(0);
  });

  test("rejects empty files and oversized files", async () => {
    const imageStorage = new MockImageStorage();

    await expect(
      uploadImage(
        { imageStorage, imageUploadRepository },
        {
          actor: adminActor,
          file: { data: new Uint8Array(), mimeType: "image/jpeg", size: 0 },
        },
      ),
    ).rejects.toThrow(new InvalidImageError("Image is required"));

    await expect(
      uploadImage(
        { imageStorage, imageUploadRepository },
        {
          actor: adminActor,
          file: {
            data: JPEG_BYTES,
            mimeType: "image/jpeg",
            size: MAX_IMAGE_SIZE_BYTES + 1,
          },
        },
      ),
    ).rejects.toThrow(new InvalidImageError("Image must be 5 MB or smaller"));

    expect(imageStorage.uploads).toHaveLength(0);
  });

  test("rejects unsupported MIME types and spoofed content", async () => {
    const imageStorage = new MockImageStorage();

    await expect(
      uploadImage(
        { imageStorage, imageUploadRepository },
        {
          actor: adminActor,
          file: {
            data: new Uint8Array([0x3c, 0x73, 0x76, 0x67, 0x3e]),
            mimeType: "image/svg+xml",
            size: 5,
          },
        },
      ),
    ).rejects.toThrow(new InvalidImageError("Image must be JPEG, PNG or WebP"));

    await expect(
      uploadImage(
        { imageStorage, imageUploadRepository },
        {
          actor: adminActor,
          file: {
            data: JPEG_BYTES,
            mimeType: "image/png",
            size: JPEG_BYTES.length,
          },
        },
      ),
    ).rejects.toThrow(new InvalidImageError("Image file content is invalid"));

    expect(imageStorage.uploads).toHaveLength(0);
  });
});

describe("createCloudinaryImageStorage", () => {
  test("returns an unconfigured adapter when credentials are missing", async () => {
    const imageStorage = createCloudinaryImageStorage({});

    expect(imageStorage).toBeInstanceOf(UnconfiguredImageStorage);
    await expect(
      imageStorage.uploadImage({
        data: JPEG_BYTES,
        mimeType: "image/jpeg",
      }),
    ).rejects.toThrow(ImageStorageNotConfiguredError);
  });

  test("does not throw at creation when credentials are present", () => {
    const imageStorage = createCloudinaryImageStorage({
      CLOUDINARY_CLOUD_NAME: "demo",
      CLOUDINARY_API_KEY: "key",
      CLOUDINARY_API_SECRET: "secret",
    });

    expect(imageStorage).not.toBeInstanceOf(UnconfiguredImageStorage);
  });
});
