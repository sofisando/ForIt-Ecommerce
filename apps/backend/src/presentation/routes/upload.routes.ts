import { Router } from "express";
import { UserRole } from "@forit/domain";
import {
  authMiddleware,
  requireRole,
  uploadImageMiddleware,
} from "@presentation/controllers/middleware/index.js";
import {
  releaseImageController,
  uploadImageController,
} from "@presentation/controllers/upload.controller.js";

const router = Router();

router.post(
  "/images",
  authMiddleware,
  requireRole(UserRole.ADMIN),
  uploadImageMiddleware,
  uploadImageController,
);

router.delete(
  "/images",
  authMiddleware,
  requireRole(UserRole.ADMIN),
  releaseImageController,
);

export default router;
