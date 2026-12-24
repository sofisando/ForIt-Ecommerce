import { InvalidImageError } from "@forit/domain";
import type { Request, Response } from "express";
import { uploadImage } from "@app/use-cases/index.js";
import { imageStorage } from "@infra/container/services.js";

export const uploadImageController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const file = req.file;

  if (!file) {
    throw new InvalidImageError("Image is required");
  }

  const result = await uploadImage(
    { imageStorage },
    {
      actor,
      file: {
        data: file.buffer,
        mimeType: file.mimetype,
        size: file.size,
      },
    },
  );

  res.status(201).json(result);
};
