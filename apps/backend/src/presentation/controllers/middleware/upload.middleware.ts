import { InvalidImageError, MAX_IMAGE_SIZE_BYTES } from "@forit/domain";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
  },
});

export const uploadImageMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  upload.single("image")(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        next(new InvalidImageError("Image must be 5 MB or smaller"));
        return;
      }

      if (error.code === "LIMIT_UNEXPECTED_FILE") {
        next(new InvalidImageError("Unexpected file field; use 'image'"));
        return;
      }

      next(new InvalidImageError("Invalid image upload"));
      return;
    }

    if (error) {
      next(error);
      return;
    }

    next();
  });
};
